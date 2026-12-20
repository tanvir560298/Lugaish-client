import {TanuSessionProvider,TanuCoach} from './tanu/GuidedSession.jsx';
import { TanuComingSoonPage } from './tanu/TanuComingSoon.jsx';
import { TANU_AI_AVAILABLE } from './tanu/availability.js';
import { VisitorTracker } from './components/SiteVisitors.jsx';
import {InformationPage} from './pages/InformationPage.jsx';

import { CatalogGuard } from './courses/Catalog.jsx';
import { Suspense, lazy, useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { api } from './api/client.js';
import { Layout } from './components/Layout.jsx';
import { SEO } from './components/SEO.jsx';
import { AppProvider, useAppContext } from './state/AppContext.jsx';
import { ROLES, isStudentPreview, getViewedRole } from './utils/roles.js';

const IndependentSpeaking = lazy(() => import('./courses/IndependentSpeaking.jsx').then(m => ({default:m.IndependentSpeaking})));
const ManageCourses = lazy(() => import('./courses/ManageCourses.jsx').then(m => ({default:m.ManageCourses})));
const LearningSpacesPage = lazy(() => import('./pages/LearningSpacesPage.jsx').then(module => ({ default: module.LearningSpacesPage })));
const LearningRoom = lazy(() => import('./workspace/LearningRoom.jsx').then(module => ({ default: module.LearningRoom })));
const StudyRoomPage = lazy(() => import('./pages/StudyRoomPage.jsx').then(module => ({ default: module.StudyRoomPage })));
const ClassroomPage = lazy(() => import('./pages/ClassroomPage.jsx').then(module => ({ default: module.ClassroomPage })));

const UpcomingCoursePage = lazy(() => import('./components/UpcomingCourses.jsx').then(module => ({ default: module.UpcomingCoursePage })));
const HomePage = lazy(() => import('./pages/HomePage.jsx').then(module => ({ default: module.HomePage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx').then(module => ({ default: module.DashboardPage })));
const PathwaysPage = lazy(() => import('./pages/PathwaysPage.jsx').then(module => ({ default: module.PathwaysPage })));
const PublishedLesson = lazy(() => import('./courses/PublishedLesson.jsx').then(m => ({default:m.PublishedLesson})));
const LessonPage = lazy(() => import('./pages/LessonPage.jsx').then(module => ({ default: module.LessonPage })));
const SpeakingPreviewPage = lazy(() => import('./pages/SpeakingPreviewPage.jsx').then(module=>({default:module.SpeakingPreviewPage})));
const PracticePreviewPage = lazy(() => import('./pages/PracticePreviewPage.jsx').then(module => ({ default: module.PracticePreviewPage })));
const ReviewPage = lazy(() => import('./learning/review/ReviewPage.jsx').then(m=>({default:m.ReviewPage})));
const QuizPage = lazy(() => import('./pages/QuizPage.jsx').then(module => ({ default: module.QuizPage })));
const DailyLessonsPage = lazy(() => import('./pages/DailyLessonsPage.jsx').then(module => ({ default: module.DailyLessonsPage })));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx').then(module => ({ default: module.LoginPage })));
const TodayPage = lazy(() => import('./pages/TodayPage.jsx').then(module => ({ default: module.TodayPage })));
const ProgressPage = lazy(() => import('./pages/ProgressPage.jsx').then(module => ({ default: module.ProgressPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx').then(module => ({ default: module.ProfilePage })));
const ArchitectsPage = lazy(() => import('./pages/ArchitectsPage.jsx').then(module => ({ default: module.ArchitectsPage })));
const InterviewPage = lazy(() => import('./pages/InterviewPage.jsx').then(module => ({ default: module.InterviewPage })));
const SpeakingPracticePage = lazy(() => import('./pages/SpeakingPracticePage.jsx').then(module => ({ default: module.SpeakingPracticePage })));
const CertificatePage = lazy(() => import('./pages/CertificatePage.jsx').then(module => ({ default: module.CertificatePage })));
const HtmlModulePage = lazy(() => import('./learn/html-module/FirstStepsPage.jsx').then(m=>({default:m.FirstStepsPage})));
const HtmlCoursePage = lazy(() => import('./learn/HtmlCoursePage.jsx').then(m=>({default:m.HtmlCoursePage})));
const CCoursePage = lazy(() => import('./learn/CCoursePage.jsx').then(m=>({default:m.CCoursePage})));
const JavaCoursePage = lazy(() => import('./learn/JavaCoursePage.jsx').then(m=>({default:m.JavaCoursePage})));
const JavaPracticeListingPage = lazy(() => import('./practice/java/JavaPracticeListingPage.jsx').then(m => ({ default: m.JavaPracticeListingPage })));
const JavaProblemSolverPage = lazy(() => import('./practice/java/JavaProblemSolverPage.jsx').then(m => ({ default: m.JavaProblemSolverPage })));
const IeltsWritingCoursePage = lazy(() => import('./learn/IeltsWritingCoursePage.jsx').then(m => ({default: m.IeltsWritingCoursePage})));
const IeltsCoursePage = lazy(() => import('./ielts/IeltsCoursePage.jsx').then(m => ({ default: m.IeltsCoursePage })));
const ArabicCoursePage = lazy(() => import('./arabic/ArabicCoursePage.jsx').then(m => ({ default: m.ArabicCoursePage })));
const LearnPage = lazy(() => import('./learn/LearnPages.jsx').then(m => ({default:m.LearnPage})));
const NovyraWorkspace = lazy(() => import('./novyra/NovyraWorkspace.jsx').then(module => ({ default: module.NovyraWorkspace })));
import { NovyraProvider } from './novyra/NovyraContext.jsx';
import { TanuGuideBot } from './components/TanuGuideBot.jsx';

function PageFallback() {
  return (
    <div className="grid min-h-[60svh] place-items-center" role="status" aria-label="Loading page">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-500/20 border-t-blue-500" />
    </div>
  );
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const scrollToAnchor = () => {
        const target = document.getElementById(hash.slice(1));
        if (!target) return false;
        target.scrollIntoView();
        return true;
      };
      if (scrollToAnchor()) return undefined;
      const observer = new MutationObserver(() => {
        if (scrollToAnchor()) observer.disconnect();
      });
      observer.observe(document.body, { childList: true, subtree: true });
      return () => observer.disconnect();
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

function ProtectedRoute({ children }) {
  const { state } = useAppContext();
  const location = useLocation();

  if (!state.isLoggedIn) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}

function formatLaunchDate(value, dateKey = '') {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (match) {
    const [year, month, day] = match.slice(1).map(Number);
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'long', timeZone: 'UTC' })
      .format(new Date(Date.UTC(year, month - 1, day)));
  }
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(date);
}

function CourseLaunchGuard({ children }) {
  const { state } = useAppContext();
  const [reloadKey, setReloadKey] = useState(0);
  const [launchState, setLaunchState] = useState({ loading: true, started: false, startAt: '', startDate: '', error: '' });
  const isWebDeveloper = !isStudentPreview(state)
    && [ROLES.webDeveloper, ROLES.tester, ROLES.instructor, ROLES.editor, ROLES.intern].includes(state.userRole);

  useEffect(() => {
    if (isWebDeveloper || state.activePathway === 'paid_batch') {
      setLaunchState({ loading: false, started: true, startAt: '', startDate: '', error: '' });
      return undefined;
    }

    let ignore = false;
    setLaunchState(current => ({ ...current, loading: true, error: '' }));
    api.getDayModules(state.activePathway, { learnerPreview: isStudentPreview(state) })
      .then(response => {
        if (ignore) return;
        const courseSchedule = response.courseSchedule ?? response;
        setLaunchState({
          loading: false,
          started: courseSchedule.courseStarted === true,
          startAt: typeof courseSchedule.courseStartAt === 'string' ? courseSchedule.courseStartAt : '',
          startDate: typeof courseSchedule.courseStartDate === 'string' ? courseSchedule.courseStartDate : '',
          error: '',
        });
      })
      .catch(error => {
        if (!ignore) {
          setLaunchState({
            loading: false,
            started: false,
            startAt: '',
            startDate: '',
            error: error.message || 'The course launch status could not be verified.',
          });
        }
      });

    return () => {
      ignore = true;
    };
  }, [isWebDeveloper, reloadKey, state.activePathway, state.userRole, state.webDeveloperMode]);

  if (isWebDeveloper || launchState.started) return children;
  if (launchState.loading) return <PageFallback />;

  return (
    <section className="mx-auto grid min-h-[60svh] max-w-3xl place-items-center py-10">
      <div className="section-card w-full p-8 text-center sm:p-12">
        <p className="text-xs font-black uppercase tracking-[0.28em] text-emerald-400">Course schedule</p>
        <h1 className="mt-4 text-3xl font-black text-white sm:text-4xl">
          {launchState.error ? 'Course access is temporarily unavailable' : 'Your course has not started yet'}
        </h1>
        <p className="mx-auto mt-4 max-w-xl leading-7 text-slate-400">
          {launchState.error
            ? `${launchState.error} Learning pages stay locked until the server can verify your course schedule.`
            : `Lessons, speaking practice, interviews, and quizzes will open from the server-scheduled launch${launchState.startAt || launchState.startDate ? ` on ${formatLaunchDate(launchState.startAt, launchState.startDate)}` : ''}.`}
        </p>
        {launchState.error && (
          <button type="button" onClick={() => setReloadKey(value => value + 1)} className="glow-button glow-button-muted mt-7">
            Retry schedule check
          </button>
        )}
      </div>
    </section>
  );
}

function StudentLesson() { const {state}=useAppContext(); return !isStudentPreview(state)&&[ROLES.webDeveloper,ROLES.instructor,ROLES.editor,ROLES.tester].includes(state.userRole)?<LessonPage/>:<PublishedLesson/>; }

function DashboardEntry(){const {state}=useAppContext();return getViewedRole(state)===ROLES.learner?<Navigate to='/progress' replace/>:<DashboardPage/>;}

function ProtectedCourseRoute({ children }) {
  return <ProtectedRoute><CatalogGuard staff><CourseLaunchGuard>{children}</CourseLaunchGuard></CatalogGuard></ProtectedRoute>;
}

export default function App() {
  return (
    <AppProvider>
      <NovyraProvider>
      <TanuSessionProvider>
        <SEO />
        <VisitorTracker />
        <ScrollToTop />
        <Layout>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path='/' element={<HomePage />} />
              <Route path='/privacy' element={<InformationPage kind="privacy"/>}/>
              <Route path='/terms' element={<InformationPage kind="terms"/>}/>
              <Route path='/support' element={<InformationPage kind="support"/>}/>
              <Route path='/login' element={<LoginPage />} />
              <Route path='/signup' element={<Navigate to="/login" replace />} />
              <Route path='/auth' element={<Navigate to="/login" replace />} />
              <Route path='/manage-courses' element={<ProtectedRoute><ManageCourses /></ProtectedRoute>} />
              <Route path='/learn' element={<LearnPage />} />
              <Route path='/upcoming/arabic-learning' element={<Navigate to="/learn/arabic" replace />} />
              <Route path='/upcoming/:courseId' element={<UpcomingCoursePage />} />
              <Route path='/learn/arabic' element={<ArabicCoursePage />} />
              <Route path='/learn/arabic/:week/:slot' element={<ArabicCoursePage />} />
              <Route path='/learn/arabic/*' element={<ArabicCoursePage />} />
              <Route path='/learn/madinah-arabic' element={<Navigate to="/learn/arabic" replace />} />
              <Route path='/learn/arabic-learning' element={<Navigate to="/learn/arabic" replace />} />
              <Route path='/learn/web-development/html/module-1/*' element={<HtmlModulePage />} />
              <Route path='/learn/web-development/html' element={<HtmlCoursePage />} />
              <Route path='/learn/web-development/html/:videoId' element={<HtmlCoursePage />} />
              <Route path='/learn/c-programming' element={<CCoursePage />} />
              <Route path='/learn/c-programming/:videoId' element={<CCoursePage />} />
              <Route path='/learn/c' element={<Navigate to="/learn/c-programming" replace />} />
              <Route path='/learn/c/:videoId' element={<Navigate to="/learn/c-programming" replace />} />
              <Route path='/learn/java-programming' element={<JavaCoursePage />} />
              <Route path='/learn/java-programming/:videoId' element={<JavaCoursePage />} />
              <Route path='/learn/java' element={<JavaCoursePage />} />
              <Route path='/learn/java/:videoId' element={<JavaCoursePage />} />
              <Route path='/learn/nested-loops' element={<Navigate to="/learn/java-programming/05" replace />} />
              <Route path='/practice' element={<Navigate to="/practice/java/basic-io-variables" replace />} />
              <Route path='/practice/java' element={<Navigate to="/practice/java/basic-io-variables" replace />} />
              <Route path='/practice/java/basic-io-variables' element={<JavaPracticeListingPage />} />
              <Route path='/practice/java/basic-io-variables/:problemSlug' element={<JavaProblemSolverPage />} />
              <Route path='/practice/java/:topicSlug' element={<JavaPracticeListingPage />} />
              <Route path='/practice/java/:topicSlug/:problemSlug' element={<JavaProblemSolverPage />} />
              <Route path='/practice/nested-loops' element={<Navigate to="/learn/java-programming/05" replace />} />
              <Route path='/practice/c-nested-loops' element={<Navigate to="/learn/c-programming/02" replace />} />
              <Route path='/practice/java-nested-loops' element={<Navigate to="/learn/java-programming/05" replace />} />
              <Route path='/learn/c-programming/04' element={<Navigate to="/learn/c-programming/02" replace />} />
              <Route path='/learn/ielts' element={<IeltsCoursePage />} />
              <Route path='/learn/ielts/:module/:classNumber' element={<IeltsCoursePage />} />
              <Route path='/learn/ielts/*' element={<IeltsCoursePage />} />
              <Route path='/learn/ielts-writing' element={<IeltsWritingCoursePage />} />
              <Route path='/learn/ielts-writing/:day' element={<IeltsWritingCoursePage />} />
              <Route path='/tanu' element={TANU_AI_AVAILABLE ? <ProtectedRoute><NovyraWorkspace /></ProtectedRoute> : <TanuComingSoonPage />} />
              <Route path='/novyra' element={TANU_AI_AVAILABLE ? <ProtectedRoute><NovyraWorkspace /></ProtectedRoute> : <TanuComingSoonPage />} />
              <Route path='/pricing' element={<Navigate to="/learn" replace />} />
              <Route path='/course/:language' element={<Navigate to="/learn" replace />} />
              <Route path='/learning-spaces' element={<LearningSpacesPage />} />
              <Route path='/study-room' element={<LearningRoom />} />
              <Route path='/study-room/library' element={<ProtectedRoute><StudyRoomPage /></ProtectedRoute>} />
              {import.meta.env.DEV && <Route path='/learning-spaces-preview' element={<LearningSpacesPage devPreview />} />}
              {import.meta.env.DEV && <Route path='/study-room-preview' element={<StudyRoomPage devPreview />} />}
              <Route path='/classroom' element={<LearningRoom kind="classroom" />} />
              <Route path='/classroom/immersive' element={<ProtectedRoute><ClassroomPage /></ProtectedRoute>} />
              {import.meta.env.DEV && <Route path='/speaking-preview' element={<IndependentSpeaking/>} />}
              {import.meta.env.DEV && <Route path='/practice-preview' element={<CatalogGuard><PracticePreviewPage /></CatalogGuard>} />}
              {import.meta.env.DEV && <Route path='/classroom-preview' element={<ClassroomPage devPreview />} />}
              <Route path='/today' element={<ProtectedCourseRoute><StudentLesson /></ProtectedCourseRoute>} />
              <Route path='/lesson' element={<ProtectedCourseRoute><StudentLesson /></ProtectedCourseRoute>} />
              <Route path='/lesson/:day' element={<ProtectedCourseRoute><StudentLesson /></ProtectedCourseRoute>} />
              <Route path='/review-mistakes' element={<ProtectedRoute><ReviewPage /></ProtectedRoute>} />
              <Route path='/quiz' element={<ProtectedCourseRoute><QuizPage /></ProtectedCourseRoute>} />
              <Route path='/dashboard' element={<ProtectedRoute><DashboardEntry /></ProtectedRoute>} />
              <Route path='/profile' element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path='/certificate/:code' element={<CertificatePage />} />
              <Route path='/progress' element={<ProtectedRoute><ProgressPage /></ProtectedRoute>} />
              <Route path='/pathways' element={<ProtectedRoute><CatalogGuard><PathwaysPage /></CatalogGuard></ProtectedRoute>} />
              <Route path='/daily-lessons' element={<ProtectedCourseRoute><DailyLessonsPage /></ProtectedCourseRoute>} />
              <Route path='/interview' element={<ProtectedCourseRoute><InterviewPage /></ProtectedCourseRoute>} />
              <Route path='/speaking-practice' element={<ProtectedRoute><CatalogGuard staff fallback={<IndependentSpeaking/>}><CourseLaunchGuard><SpeakingPracticePage /></CourseLaunchGuard></CatalogGuard></ProtectedRoute>} />
              <Route path='/leaderboard' element={<Navigate to="/daily-lessons" replace />} />
              <Route path="/architects" element={<ArchitectsPage />} />
              <Route path='*' element={<Navigate to='/' replace />} />
            </Routes>
          </Suspense>
          <TanuGuideBot />
          <TanuCoach />
        </Layout>
      </TanuSessionProvider>
      </NovyraProvider>
    </AppProvider>
  );
}
