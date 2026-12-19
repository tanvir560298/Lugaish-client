import React, { useId } from 'react';
import { WRITING_VISUALS } from './taskVisuals.js';
import './task-visual.css';

const SERIES = ['var(--im-accent, currentColor)', 'currentColor', 'var(--im-muted, currentColor)'];
const format = (value) => new Intl.NumberFormat('en-GB').format(value);

function DataTable({ caption, headers, rows }) {
  return <div className="im-visual-table-wrap" role="region" aria-label={`${caption} data table. Scroll horizontally if needed.`} tabIndex="0"><table className="im-visual-table">
    <caption>{caption}</caption>
    <thead><tr>{headers.map((header) => <th scope="col" key={header}>{header}</th>)}</tr></thead>
    <tbody>{rows.map((row, i) => <tr key={`${row[0]}-${i}`}>{row.map((value, j) => j === 0
      ? <th scope="row" key={j}>{value}</th>
      : <td key={j}>{typeof value === 'number' ? format(value) : value}</td>)}</tr>)}</tbody>
  </table></div>;
}

function PlotAxes({ max = 100, step = 20, unit, yTop = 100, yBottom = 350 }) {
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step);
  return <g className="im-visual-axes">
    <text x="70" y="67" className="im-visual-unit">{unit}</text>
    {ticks.map((value) => {
      const y = yBottom - (value / max) * (yBottom - yTop);
      return <g key={value}><line x1="70" y1={y} x2="608" y2={y} className="im-visual-grid" />
        <text x="57" y={y + 6} textAnchor="end">{format(value)}</text></g>;
    })}
    <path d={`M70 ${yTop} V${yBottom} H608`} className="im-visual-axis" />
  </g>;
}

function Legend({ series, patternId, line = false }) {
  return <g className="im-visual-legend">{series.map((item, i) => {
    const x = 78 + i * (line ? 176 : 250);
    return <g key={item.name}>
      {line ? <><line x1={x} y1="22" x2={x + 30} y2="22" stroke={SERIES[i]} strokeWidth="3" strokeDasharray={i === 1 ? '8 5' : i === 2 ? '2 5' : undefined} />
        <circle cx={x + 15} cy="22" r="4" fill="var(--im-panel, white)" stroke={SERIES[i]} strokeWidth="2" /></>
        : <rect x={x} y="12" width="23" height="20" fill={i === 0 ? SERIES[0] : `url(#${patternId})`} stroke="currentColor" />}
      <text x={x + 39} y="28">{item.name}</text>
    </g>;
  })}</g>;
}

function Hatch({ id }) {
  return <defs><pattern id={id} width="7" height="7" patternUnits="userSpaceOnUse">
    <rect width="7" height="7" fill="var(--im-panel, white)" />
    <path d="M-2 2 L2 -2 M0 7 L7 0 M5 9 L9 5" stroke="currentColor" strokeWidth="1.5" />
  </pattern></defs>;
}

function SvgFrame({ title, description, id, children, height = 420, className = '' }) {
  return <div className="im-visual-scroll" role="region" aria-label={`${title}. Scroll horizontally if needed.`} tabIndex="0">
    <svg className={`im-visual-svg ${className}`} viewBox={`0 0 640 ${height}`} role="img" aria-labelledby={`${id}-title ${id}-desc`}>
      <title id={`${id}-title`}>{title}</title><desc id={`${id}-desc`}>{description}</desc>
      {children}
    </svg>
  </div>;
}

function SeriesTable({ visual }) {
  const percent = visual.unit.includes('%');
  return <DataTable caption={visual.title} headers={[visual.kind === 'line' ? 'Year' : 'Category', ...visual.series.map((s) => s.name + (percent ? ' (%)' : ''))]}
    rows={visual.labels.map((label, i) => [label, ...visual.series.map((s) => s.values[i])])} />;
}

function LineChart({ visual, id }) {
  const xAt = (i) => 90 + i * (496 / (visual.labels.length - 1));
  const yAt = (value) => 350 - value * 2.5;
  return <>
    <SvgFrame title={visual.title} description={visual.description} id={id}>
      <Legend series={visual.series} line />
      <PlotAxes unit={visual.unit} />
      {visual.labels.map((label, i) => <g key={label}><line x1={xAt(i)} y1="350" x2={xAt(i)} y2="357" className="im-visual-axis" /><text x={xAt(i)} y="383" textAnchor="middle">{label}</text></g>)}
      {visual.series.map((series, i) => <g key={series.name}>
        <polyline points={series.values.map((value, j) => `${xAt(j)},${yAt(value)}`).join(' ')} fill="none" stroke={SERIES[i]} strokeWidth="3.5" strokeDasharray={i === 1 ? '8 5' : i === 2 ? '2 5' : undefined} />
        {series.values.map((value, j) => <circle key={j} cx={xAt(j)} cy={yAt(value)} r="5" fill="var(--im-panel, white)" stroke={SERIES[i]} strokeWidth="2.5" />)}
      </g>)}
      <text x="338" y="414" textAnchor="middle">Year</text>
    </SvgFrame>
    <details className="im-visual-alternative"><summary>View the chart data as a table</summary><SeriesTable visual={visual} /></details>
  </>;
}

function GroupedBars({ visual, id }) {
  const max = visual.max || 100, step = visual.step || 20;
  const xAt = (i) => 158 + i * 180;
  const yAt = (value) => 350 - (value / max) * 250;
  const hatchId = `${id}-hatch`;
  return <>
    <SvgFrame title={visual.title} description={visual.description} id={id}>
      <Hatch id={hatchId} /><Legend series={visual.series} patternId={hatchId} />
      <PlotAxes max={max} step={step} unit={visual.unit} />
      {visual.labels.map((label, i) => <g key={label}>
        {visual.series.map((series, j) => {
          const x = xAt(i) - 53 + j * 55, value = series.values[i], y = yAt(value);
          return <g key={series.name}><rect x={x} y={y} width="47" height={350 - y} fill={j === 0 ? SERIES[0] : `url(#${hatchId})`} stroke="currentColor" strokeWidth="1.25" />
            <text x={x + 23.5} y={y - 10} textAnchor="middle" className="im-visual-value">{format(value)}</text></g>;
        })}
        <text x={xAt(i)} y="386" textAnchor="middle">{label}</text>
      </g>)}
    </SvgFrame>
    <details className="im-visual-alternative"><summary>View the chart data as a table</summary><SeriesTable visual={visual} /></details>
  </>;
}

function Process({ visual, id }) {
  const marker = `${id}-arrow`;
  return <>
    <SvgFrame title={visual.title} description={visual.description} id={id} height={760}>
      <defs><marker id={marker} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="currentColor" /></marker></defs>
      {visual.stages.map((lines, i) => {
        const y = 18 + i * 105;
        return <g key={i}>
          <rect x="62" y={y} width="516" height="78" rx="7" className="im-visual-process-box" />
          <circle cx="93" cy={y + 39} r="16" className="im-visual-process-number" /><text x="93" y={y + 45} textAnchor="middle">{i + 1}</text>
          <text x="129" y={y + 30}>{lines[0]}<tspan x="129" dy="27">{lines[1]}</tspan></text>
          {i < visual.stages.length - 1 && <path d={`M320 ${y + 80} V${y + 100}`} className="im-visual-axis" markerEnd={`url(#${marker})`} />}
        </g>;
      })}
      <text x="320" y="752" textAnchor="middle" className="im-visual-note-svg">Linear process · no recycling loop shown</text>
    </SvgFrame>
    <details className="im-visual-alternative"><summary>Read the stages as a list</summary><ol>{visual.stages.map((stage, i) => <li key={i}>{stage.join('. ')}.</li>)}</ol></details>
  </>;
}

function Feature({ x, y, width, height, lines, changed = false }) {
  return <g><rect x={x} y={y} width={width} height={height} rx="3" className={`im-visual-map-feature${changed ? ' im-visual-map-changed' : ''}`} />
    <text x={x + width / 2} y={y + height / 2 - ((lines.length - 1) * 12) + 6} textAnchor="middle">
      {lines.map((line, i) => <tspan x={x + width / 2} dy={i === 0 ? 0 : 24} key={line}>{line}</tspan>)}
    </text></g>;
}

function ParkMap({ year, visual, id }) {
  const after = year === '2025';
  const description = after
    ? 'In 2025, the eastern playground extends farther north. A café replaces the south-west storage room, with outdoor seating immediately north of it. Bicycle parking replaces the south-east car park. A new east–west path joins the café to the playground across the central path. The pond, lawn, central north–south path, entrance and boundary remain unchanged.'
    : 'In 2010, a central north–south path connects the southern entrance with a northern pond. The lawn is west of the path and the playground east. A storage room occupies the south-west corner and a car park the south-east corner.';
  return <div className="im-visual-map"><h4>{year}</h4>
    <SvgFrame title={`Greenbank Park in ${year}`} description={`${description} Feature boxes show relative locations only, not scaled shapes or dimensions.`} id={`${id}-${year}`} height={485}>
      <rect x="75" y="62" width="490" height="370" rx="0" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M320 145 V432" className="im-visual-map-path" />
      <Feature x={260} y={85} width={120} height={60} lines={['Pond']} />
      <Feature x={105} y={178} width={140} height={76} lines={['Lawn']} />
      <Feature x={401} y={after ? 150 : 210} width={140} height={125 + (after ? 60 : 0)} lines={after ? ['Enlarged', 'playground'] : ['Playground']} changed={after} />
      {after && <path d="M245 333 H401" className="im-visual-map-path im-visual-map-new-path" />}
      <Feature x={105} y={312} width={140} height={66} lines={after ? ['Café'] : ['Storage', 'room']} changed={after} />
      {after && <Feature x={105} y={263} width={140} height={44} lines={['Outdoor seating']} changed />}
      <Feature x={401} y={355} width={140} height={58} lines={after ? ['Bicycle', 'parking'] : ['Car park']} changed={after} />
      <rect x="306" y="428" width="28" height="8" fill="var(--im-panel, white)" />
      <text x="320" y="465" textAnchor="middle">Entrance</text>
      <path d="M599 111 V67 M590 78 L599 67 L608 78" className="im-visual-axis" />
      <text x="599" y="49" textAnchor="middle">N</text>
      <text x="345" y="237" transform="rotate(-90 345 237)" textAnchor="middle" className="im-visual-note-svg">Central path</text>
    </SvgFrame>
  </div>;
}

function Maps({ visual, id }) {
  return <><p className="im-visual-guidance">Schematic locations only. Feature boxes do not show actual shapes or dimensions. North is at the top.</p>
    <div className="im-visual-map-pair">{visual.years.map((year) => <ParkMap visual={visual} year={year} id={id} key={year} />)}</div>
    <p className="im-visual-guidance">Read the full map descriptions in the task for a text alternative.</p>
  </>;
}

function SingleBars({ chart, id }) {
  const xAt = (i) => 128 + i * (450 / (chart.labels.length - 1));
  const yAt = (value) => 350 - value / chart.max * 250;
  return <div className="im-visual-subchart"><h4>{chart.title}</h4>
    <SvgFrame title={chart.title} description={`The vertical axis starts at zero. ${chart.unit}. The exact data are available in the table below.`} id={id}>
      <PlotAxes max={chart.max} step={chart.step} unit={chart.unit} />
      {chart.values.map((value, i) => <g key={chart.labels[i]}>
        <rect x={xAt(i) - 34} y={yAt(value)} width="68" height={350 - yAt(value)} fill="var(--im-accent, currentColor)" stroke="currentColor" />
        <text x={xAt(i)} y={yAt(value) - 11} textAnchor="middle">{format(value)}</text>
        <text x={xAt(i)} y="385" textAnchor="middle">{chart.labels[i]}</text>
      </g>)}
    </SvgFrame>
    <details className="im-visual-alternative"><summary>View these data as a table</summary><DataTable caption={chart.title} headers={['Category', chart.unit]} rows={chart.labels.map((label, i) => [label, chart.values[i]])} /></details>
  </div>;
}

export function TaskVisual({ lessonId }) {
  const reactId = useId();
  const visual = WRITING_VISUALS[lessonId];
  if (!visual) return null;
  const id = `ielts-${lessonId}-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return <figure className="im-task-visual">
    <figcaption>{visual.title}</figcaption>
    {visual.kind !== 'table' && <p className="im-visual-guidance">On a narrow screen, swipe across the figure or focus it and use the arrow keys. The complete task data also appear in the text above.</p>}
    {visual.kind === 'line' && <LineChart visual={visual} id={id} />}
    {visual.kind === 'grouped-bar' && <GroupedBars visual={visual} id={id} />}
    {visual.kind === 'process' && <Process visual={visual} id={id} />}
    {visual.kind === 'maps' && <Maps visual={visual} id={id} />}
    {visual.kind === 'table' && <><p className="im-visual-guidance">{visual.description}</p><DataTable caption="Museum comparison" headers={visual.headers} rows={visual.rows} /></>}
    {visual.kind === 'two-charts' && <><p className="im-visual-guidance">{visual.description}</p>{visual.charts.map((chart, i) => <SingleBars chart={chart} id={`${id}-${i}`} key={chart.title} />)}</>}
  </figure>;
}
