import { weekIndex } from './curriculumIndex.js';
import { vocabularyIndex } from './vocabularyIndex.js';
import { classKey, normalizeArabicAnswer } from './engine.js';

export const levels = [
  { id:1, titleBn:'বর্ণ থেকে নিজের প্রথম বাক্য', titleAr:'الْبِدَايَةُ وَالتَّوَاصُلُ', range:[1,13], color:'mint', bridge:'Madinah Book 1-এর ভিত্তি ও লিপি-প্রস্তুতি', outcomeBn:'হারাকাতসহ ছোট লেখা পড়া, পরিচয় দেওয়া, সহজ প্রশ্ন করা ও নিজের বাক্য লেখা।', milestoneBn:'এক মিনিটের পরিচয়, ছোট লেখা পড়ে পূর্ণ বাক্যে উত্তর।' },
  { id:2, titleBn:'দৈনন্দিন জীবন থেকে সংযুক্ত ভাষা', titleAr:'الْحَيَاةُ الْيَوْمِيَّةُ', range:[14,26], color:'blue', bridge:'Madinah Book 2-এর নির্বাচিত ভাষিক ভিত্তি', outcomeBn:'অতীত ও বর্তমান নিয়ে বলা, পরিকল্পনা বোঝানো, ছোট অনুচ্ছেদ পড়ে কারণসহ উত্তর দেওয়া।', milestoneBn:'দুই মিনিটের সংলাপ, ৪০–৫০ শব্দের উত্তর ও নির্দেশনা অনুসরণ।' },
  { id:3, titleBn:'গঠন বোঝা, যুক্তি খুঁজে পড়া', titleAr:'الْقِرَاءَةُ وَالتَّعْبِيرُ', range:[27,39], color:'gold', bridge:'Madinah Book 3A-এর বিষয়ভিত্তিক সহায়ক অনুশীলন', outcomeBn:'ক্রিয়ার গঠন ও প্রসঙ্গ কাজে লাগিয়ে দীর্ঘতর লেখা বোঝা, ব্যাখ্যা ও তুলনা করা।', milestoneBn:'আংশিক হারাকাতবিহীন লেখা, ৫০–৯০ শব্দের প্রমাণভিত্তিক উত্তর।' },
  { id:4, titleBn:'বিশ্ববিদ্যালয়ের পাঠ ও প্রশ্নের প্রস্তুতি', titleAr:'الْقِرَاءَةُ الْأَكَادِيمِيَّةُ', range:[40,52], color:'rose', bridge:'Madinah Book 3B ও স্বতন্ত্র একাডেমিক পাঠ-সেতু', outcomeBn:'প্রশ্নের চাহিদা শনাক্ত করা, মূল লেখার প্রমাণ দিয়ে সংজ্ঞা, সারাংশ ও তুলনামূলক উত্তর তৈরি।', milestoneBn:'অদেখা লেখা, তিন মিনিটের মৌখিক ব্যাখ্যা ও সময় ধরে লিখিত উত্তর।' },
];
export const weeks = weekIndex;
export const classes = weeks.flatMap(week=>week.classes.map(unit=>({...unit,id:classKey(week.week,unit.slot),week:week.week,level:week.level,duration:week.week%13===0?60:50,weekData:week})));
export const findClass = (week,slot) => classes.find(unit=>unit.week===Number(week)&&unit.slot===Number(slot));
export const findClassById = id => classes.find(unit=>unit.id===id);
export const classUrl = unit => `/learn/arabic/${String(unit.week).padStart(2,'0')}/${unit.slot}`;
export const vocabulary = vocabularyIndex;
const vocabularyMap = new Map();
for (const item of vocabulary) if (!vocabularyMap.has(normalizeArabicAnswer(item.ar, 'exact'))) vocabularyMap.set(normalizeArabicAnswer(item.ar, 'exact'),item);
export const uniqueVocabulary = [...vocabularyMap.values()];
const levelLoaders = [
  () => import('./level1.js').then(module=>module.level1Weeks),
  () => import('./level2.js').then(module=>module.level2Weeks),
  () => import('./level3.js').then(module=>module.level3Weeks),
  () => import('./level4.js').then(module=>module.level4Weeks),
];
export async function loadFullClass(weekNumber,slot) {
  const metadata=findClass(weekNumber,slot);
  if(!metadata)return null;
  const content=await levelLoaders[metadata.level-1]();
  const week=content.find(item=>item.week===metadata.week),unit=week?.classes.find(item=>item.slot===metadata.slot);
  if(!week||!unit)throw new Error('পাঠের তথ্য পাওয়া যাচ্ছে না।');
  return {...metadata,...unit,weekData:week};
}
export const rhythm = [
  {day:'দিন ১',task:'শিখি ও লিখি',detail:'প্রথম ক্লাস: নতুন গঠন বুঝুন, উদাহরণ পড়ুন, নিজের বাক্য লিখুন।'},
  {day:'দিন ২',task:'ছোট পুনরাবৃত্তি',detail:'১৫–২০ মিনিট: আগের শব্দ না দেখে মনে করুন, বাক্যগুলো জোরে পড়ুন।'},
  {day:'দিন ৩',task:'শুনি ও বলি',detail:'দ্বিতীয় ক্লাস: সংলাপ শুনুন, ভূমিকা বদলে বলুন, নিজের উত্তর রেকর্ড করুন।'},
  {day:'দিন ৪',task:'মনে করে ব্যবহার',detail:'১৫–২০ মিনিট: মডেল বন্ধ রেখে শব্দগুলো দিয়ে নতুন বাক্য বলুন।'},
  {day:'দিন ৫',task:'পড়ি ও উত্তর দিই',detail:'তৃতীয় ক্লাস: মূল লেখা বুঝুন, প্রশ্নের নির্দেশনা চিহ্নিত করে উত্তর লিখুন।'},
  {day:'দিন ৬',task:'ফিরে দেখা',detail:'২০–৩০ মিনিট: ভুলের খাতা, পুরোনো শব্দ ও সাপ্তাহিক কাজের নমুনা পর্যালোচনা করুন।'},
  {day:'দিন ৭',task:'বিশ্রাম ও জায়গা রাখা',detail:'বিশ্রাম নিন। ক্লাস বাকি থাকলে নতুন পাঠ না বাড়িয়ে একটি অসমাপ্ত কাজ শেষ করুন।'},
];
export const resources = [
  {titleBn:'বিশ্ববিদ্যালয়ের ভাষা-প্রস্তুতির পাঠক্রম',descriptionBn:'প্রাতিষ্ঠানিক চার স্তরে পড়া, লেখা, শোনা, বলা ও ভাষার গঠন একসঙ্গে থাকার মূল সূত্র। Lugaish-এর কোর্স একটি স্বাধীন প্রস্তুতি-সেতু।',url:'https://iu.edu.sa/colleges/Institute/diplome/LinguisticPreparation'},
  {titleBn:'মদিনা সিরিজের চার-খণ্ডের সংস্করণ',descriptionBn:'মূল তিন বই এই সংস্করণে 1, 2, 3A ও 3B হিসেবে সাজানো। লেখকের অনুমোদিত উৎসের বই ও নির্দেশনা দেখুন।',url:'https://drvaniya.com/?page_id=6043'},
  {titleBn:'মূল বই ও সহায়ক পাঠ',descriptionBn:'লেখকের পাঠ, পড়া, লেখা ও বানানবিষয়ক উপকরণ। উৎসের নিজস্ব ব্যবহারের শর্ত মেনে ব্যক্তিগত পড়াশোনায় ব্যবহার করুন।',url:'https://drvaniya.com/?page_id=15824'},
  {titleBn:'সংলাপ ও ব্যবহারিক ভাষা',descriptionBn:'শোনা ও বলা চালু রাখতে গ্রেড করা কথোপকথনের সহায়ক উৎস।',url:'https://drvaniya.com/?page_id=15830'},
  {titleBn:'মদিনার পরে আসল পাঠে অগ্রসর হওয়া',descriptionBn:'শেষ স্তরের পরে শিক্ষকসহ প্রামাণ্য লেখা ও ভাষা-ব্যাখ্যার দিকে যাওয়ার একটি উৎস।',url:'https://drvaniya.com/?page_id=1420'},
];
export const placementQuestions = [
  {id:'p1',type:'choice',promptBn:'بِ-এ কোন ছোট স্বর আছে?',options:['ই','আ','উ'],answer:'ই',explanationBn:'বর্ণের নিচে কাসরা: بِ = বি।'},
  {id:'p2',type:'choice',promptBn:'কোন বর্ণটি তার পরের বর্ণের সঙ্গে যুক্ত হয় না?',options:['ر','ب','م'],answer:'ر',explanationBn:'ا د ذ ر ز و পরের বর্ণের সঙ্গে যুক্ত হয় না।'},
  {id:'p3',type:'choice',promptBn:'কোন বানানটি مدرسة-এর মতো তা মারবুতা দিয়ে শেষ?',options:['مَدْرَسَةٌ','مَدْرَسَهٌ','مَدْرَسَيٌ'],answer:'مَدْرَسَةٌ',explanationBn:'শেষে ة; ه বা ي দিয়ে বদলে দেওয়া সঠিক বানান নয়।'},
  {id:'p4',type:'choice',promptBn:'هٰذَا كِتَابُ الطَّالِبِ — কোন অর্থটি ঠিক?',options:['এটি ছাত্রের বই।','ছাত্রটি একটি বই।','ছাত্র বই লিখল।'],answer:'এটি ছাত্রের বই।',explanationBn:'كتاب الطالب একটি ইদাফা: ছাত্রের বই।'},
  {id:'p5',type:'choice',promptBn:'হরফে জর مِنْ-এর পরে কোনটি ঠিক?',options:['مِنَ الْمَدْرَسَةِ','مِنَ الْمَدْرَسَةُ','مِنَ الْمَدْرَسَةَ'],answer:'مِنَ الْمَدْرَسَةِ',explanationBn:'এখানে المدرسة হরফে জর-এর পরে মাজরুর; কাসরা হবে।'},
  {id:'p6',type:'choice',promptBn:'“আমি গতকাল পাঠটি পড়েছি”—কোন বাক্যটি ঠিক?',options:['قَرَأْتُ الدَّرْسَ أَمْسِ.','يَقْرَأُ الدَّرْسَ غَدًا.','اِقْرَأِ الدَّرْسَ.'],answer:'قَرَأْتُ الدَّرْسَ أَمْسِ.',explanationBn:'قَرَأْتُ প্রথম পুরুষ অতীত; أمس গতকাল।'},
  {id:'p7',type:'choice',promptBn:'لَمْ-যুক্ত বাক্যটি নির্বাচন করুন।',options:['لَمْ أَكْتُبْ.','لَمْ أَكْتُبُ.','لَمْ كَتَبْتُ.'],answer:'لَمْ أَكْتُبْ.',explanationBn:'لم মুদারে-কে জজম করে এবং অতীতের নাকচ অর্থ দেয়।'},
  {id:'p8',type:'choice',promptBn:'“লেখা থেকে খুঁজে বের করুন”—কোন নির্দেশ?',options:['اسْتَخْرِجْ مِنَ النَّصِّ','عَرِّفْ الْكَلِمَةَ','نَاقِشِ الْفِكْرَةَ'],answer:'اسْتَخْرِجْ مِنَ النَّصِّ',explanationBn:'استخرج মানে চাওয়া উপাদানটি মূল লেখা থেকে তুলুন।'},
  {id:'p9',type:'choice',promptBn:'قَارِنْ بَيْنَ الْفِكْرَتَيْنِ — কী করতে হবে?',options:['একই মানদণ্ডে দুটি ধারণার মিল-অমিল দেখাতে হবে।','কেবল একটি ধারণার সংজ্ঞা লিখতে হবে।','প্রথম বাক্যটি নকল করতে হবে।'],answer:'একই মানদণ্ডে দুটি ধারণার মিল-অমিল দেখাতে হবে।',explanationBn:'قارن তুলনা করতে বলে; দুই দিক ও মানদণ্ড প্রয়োজন।'},
];
export function placementSuggestion(results) {
  const correct=(from,to)=>results.slice(from,to).filter(result=>result.correct).length;
  if(correct(0,3)<3)return {week:1,textBn:'লিপি ও ধ্বনির সেতু দিয়ে শুরু করুন। আগে পড়েছেন এমন অংশ দ্রুত ফিরে দেখতে পারেন।'};
  if(correct(3,5)<2)return {week:4,textBn:'সহজ বাক্য ও ইদাফা থেকে শুরু করা উপকারী। প্রথম তিন সপ্তাহের ধ্বনি-চর্চা দেখে নিন।'};
  if(correct(5,7)<2)return {week:14,textBn:'ক্রিয়া ও সংযুক্ত বাক্যের স্তর দিয়ে শুরু করে আগের শব্দগুলো যাচাই করুন।'};
  return {week:27,textBn:'তৃতীয় স্তরের প্রথম পাঠ চেষ্টা করুন; পড়া বা নিজের উত্তর কঠিন হলে দ্বিতীয় স্তর থেকে গতি ঠিক করুন। এই ছোট যাচাই কোনো দক্ষতার সনদ নয়।'};
}
