import { mkdtemp, readFile, rm, mkdir, writeFile, stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { level1Weeks } from '../../src/arabic/level1.js';
import { level2Weeks } from '../../src/arabic/level2.js';
import { level3Weeks } from '../../src/arabic/level3.js';
import { level4Weeks } from '../../src/arabic/level4.js';
import { alphabet } from '../../src/arabic/toolkit.js';

const directory = new URL('../../public/audio/arabic/', import.meta.url);
const weeks=[...level1Weeks,...level2Weeks,...level3Weeks,...level4Weeks].sort((a,b)=>a.week-b.week);
const filePath = name => fileURLToPath(new URL(name,directory));
const sha = text => createHash('sha256').update(text,'utf8').digest('hex');
const sources = [
  ...weeks.flatMap(week=>[
    {id:`week-${String(week.week).padStart(2,'0')}-dialogue`,text:week.dialogue.map(line=>line.ar).join('\n')},
    {id:`week-${String(week.week).padStart(2,'0')}-reading`,text:week.reading.ar},
  ]),
  ...alphabet.map(letter=>({id:letter.audioId,text:letter.nameAr})),
];
if(weeks.length!==52||sources.length!==132)throw new Error('Complete52-week course required before generating or checking audio.');
const run=(command,args)=>{const result=spawnSync(command,args,{encoding:'utf8',maxBuffer:1024*1024});if(result.status!==0)throw new Error(`${command} failed: ${result.stderr||result.error?.message||result.status}`);return result.stdout.trim();};
const hasProbe=spawnSync('ffprobe',['-version'],{stdio:'ignore'}).status===0;
function duration(path){return Number(run('ffprobe',['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',path]));}

if(process.argv.includes('--check')){
  const manifest=JSON.parse(await readFile(new URL('manifest.json',directory),'utf8'));
  if(manifest.files.length!==sources.length)throw new Error('Audio manifest count does not match course.');
  for(const source of sources){
    const entry=manifest.files.find(item=>item.id===source.id),file=await stat(filePath(`${source.id}.mp3`));
    if(!entry||entry.sourceSha256!==sha(source.text)||entry.bytes!==file.size||file.size<500)throw new Error(`Audio source or file mismatch: ${source.id}`);
    if(hasProbe){const seconds=duration(filePath(`${source.id}.mp3`));if(!(seconds>0)||Math.abs(seconds-entry.seconds)>.15)throw new Error(`Invalid audio duration: ${source.id}`);}
  }
  console.log(`Verified ${sources.length} Arabic MP3s, ${hasProbe?'including ffprobe durations':'source and file integrity'}.`);
}else{
  if(process.platform!=='darwin')throw new Error('Generation requires macOS say with the Majed Arabic voice. Existing MP3s work on all platforms.');
  if(!hasProbe)throw new Error('Install ffmpeg/ffprobe before generation.');
  await mkdir(directory,{recursive:true});
  const temporary=await mkdtemp(join(tmpdir(),'lugaish-arabic-audio-'));
  const files=[];
  try{
    for(const source of sources){
      const text=join(temporary,'source.txt'),aiff=join(temporary,'speech.aiff'),output=filePath(`${source.id}.mp3`);
      await writeFile(text,source.text,'utf8');
      run('say',['-v','Majed','-r','135','-f',text,'-o',aiff]);
      run('ffmpeg',['-y','-hide_banner','-loglevel','error','-i',aiff,'-ac','1','-ar','22050','-b:a','48k','-map_metadata','-1',output]);
      const seconds=duration(output),file=await stat(output);
      if(!(seconds>0))throw new Error(`Empty audio: ${source.id}`);
      files.push({id:source.id,sourceSha256:sha(source.text),bytes:file.size,seconds});
      console.log(`${source.id}: ${seconds.toFixed(1)}s`);
    }
    await writeFile(new URL('manifest.json',directory),JSON.stringify({version:1,voice:'macOS Majed (ar_001)',rate:135,encoding:'mono MP3, 22050Hz, 48kbps',files},null,2)+'\n');
  }finally{await rm(temporary,{recursive:true,force:true});}
  console.log(`Generated ${files.length} original synthetic Arabic audio files.`);
}
