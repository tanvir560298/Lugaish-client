import { UpcomingCourses } from '../components/UpcomingCourses.jsx';
import { WebDevelopmentCourse } from '../components/WebDevelopmentCourse.jsx';
import { CProgrammingCourse } from '../components/CProgrammingCourse.jsx';
import { JavaProgrammingCourse } from '../components/JavaProgrammingCourse.jsx';
import { IeltsWritingCourse } from '../components/IeltsWritingCourse.jsx';
import { IeltsMasteryCourse } from '../ielts/IeltsMasteryCourse.jsx';
import { ArabicCourseCard } from '../arabic/ArabicCourseCard.jsx';
import './learn.css';

export function LearnPage() {
  return (
    <div className="lx-learn course-catalog">
      <header className="course-catalog-heading">
        <p className="lx-eyebrow">A CLEAR PLACE TO START</p>
        <h1>Build a skill.<br/>Make it yours.</h1>
        <p className="lx-lead">
          Learn Arabic with a complete year of guided practice, prepare for IELTS across all four skills, or start with programming and web development.
        </p>
      </header>
      <section className="catalog-ongoing" aria-labelledby="ongoing-title">
        <div className="course-section-heading">
          <h2 id="ongoing-title">Ongoing courses</h2>
          <span>06 COURSES · OPEN NOW</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <ArabicCourseCard />
          <IeltsMasteryCourse />
          <IeltsWritingCourse />
          <JavaProgrammingCourse />
          <CProgrammingCourse />
          <WebDevelopmentCourse />
        </div>
      </section>
      <UpcomingCourses />
    </div>
  );
}
