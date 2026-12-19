// Exact stimuli used in readingWriting.js. These are original, illustrative datasets.
export const WRITING_VISUALS = {
  'writing-02': {
    kind: 'line', title: 'Commuting in Lanton, 2010–2025',
    description: 'Percentage of commuters using car, bus and bicycle. The vertical axis starts at zero. Exact data are available below the chart.',
    unit: 'Commuters (%)', labels: ['2010', '2015', '2020', '2025'],
    series: [
      { name: 'Car', values: [60, 55, 48, 40] },
      { name: 'Bus', values: [30, 30, 32, 35] },
      { name: 'Bicycle', values: [10, 15, 20, 25] },
    ],
  },
  'writing-04': {
    kind: 'grouped-bar', title: 'Leisure participation in Norby, 2025',
    description: 'Participation rates within each age group. People could choose more than one activity. The vertical axis starts at zero.',
    unit: 'Participation (% of age group)', labels: ['Gym exercise', 'Team sports', 'Walking'],
    series: [
      { name: 'Ages 18–29', values: [60, 40, 45] },
      { name: 'Ages 60+', values: [25, 15, 70] },
    ],
  },
  'writing-06': {
    kind: 'process', title: 'Making recycled glass tiles',
    description: 'A linear seven-stage process. Non-glass material leaves during sorting. No loop, temperature or processing time is specified.',
    stages: [
      ['Collect used glass', 'in bins'],
      ['Sort by colour', 'Remove non-glass material'],
      ['Wash the glass', 'Crush into small pieces'],
      ['Heat in a furnace', 'until the glass melts'],
      ['Pour molten glass', 'into square moulds'],
      ['Move filled moulds', 'through a cooling tunnel'],
      ['Remove and inspect solid tiles', 'Pack for sale'],
    ],
  },
  'writing-08': {
    kind: 'maps', title: 'Greenbank Park: 2010 and 2025',
    description: 'Schematic maps based on the supplied locations. North is at the top. The rectangular boundary, entrance, central path, pond and lawn are unchanged. Feature boxes indicate locations, not scaled shapes or dimensions.',
    years: ['2010', '2025'],
  },
  'writing-10': {
    kind: 'table', title: 'Museum visits and spending, 2025',
    description: 'Annual visits are shown in thousands. Average spending per visit is in pounds and includes optional purchases. Admission prices are not supplied.',
    headers: ['Museum', 'Annual visits (thousands)', 'Average spending per visit (£)'],
    rows: [['History', 240, 8], ['Science', 180, 12], ['Art', 120, 15], ['Transport', 60, 10]],
  },
  'writing-12': {
    kind: 'two-charts', title: 'Eastmere Adult College, 2025',
    description: 'Course enrolments and facility satisfaction are separate measures. The survey covers learners across all courses and gives no course-specific satisfaction data.',
    charts: [
      { title: 'Course enrolments', unit: 'Enrolments', max: 400, step: 100, labels: ['Languages', 'Computing', 'Art', 'Cooking'], values: [400, 300, 200, 100] },
      { title: 'Facility satisfaction', unit: 'Learners satisfied (%)', max: 100, step: 20, labels: ['Library', 'Classrooms', 'Café'], values: [90, 80, 60] },
    ],
  },
  'writing-15': {
    kind: 'grouped-bar', title: 'Active leisure-centre memberships',
    description: 'Active memberships in the same month of 2020 and 2025. The vertical axis starts at zero. Reasons for changes are not supplied.',
    unit: 'Active memberships', labels: ['Riverside', 'Hilltop', 'Eastgate'], max: 1500, step: 300,
    series: [
      { name: '2020', values: [800, 1000, 600] },
      { name: '2025', values: [1200, 900, 1500] },
    ],
  },
};
