import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { upcomingCourses } from '../data/upcomingCourses.js';

const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://lugaish.vercel.app').replace(/\/$/, '');

const DEFAULT_SEO = {
  title: 'Lugaish | Learn C Programming & Web Development. Build Your Next Chapter.',
  description: 'Learn C programming and web development with free structured video lessons, sequential unlocking, and interactive coding practice.',
  keywords: 'C programming, web development, HTML course, free programming course, learn C, Lugaish',
  image: `${SITE_URL}/og-image.svg`,
};

const ROUTE_SEO = {
  '/': DEFAULT_SEO,
  '/study-room': {
    title: 'Study Room | Lugaish',
    description: 'Your free personal study desk with a focus timer, private notebook, PDF reader and study checklist. No course enrollment needed.',
  },
  '/classroom': {
    title: 'Classroom | Lugaish',
    description: 'Watch free lessons or bring your own YouTube learning video. Take notes and make time to learn, without course enrollment.',
  },
  '/learn': {
    title: 'Courses | Lugaish',
    description: 'Explore IELTS practice in all four skills, plus free programming and web development courses with hands-on practice.',
  },
  '/learn/c-programming': {
    title: 'C Programming Course | Lugaish',
    description: 'Master C programming from scratch in English with step-by-step sequential unlocking and interactive practice problems.',
    keywords: 'C programming, learn C, C language, C programming English, coding for beginners, Lugaish',
  },
  '/learn/c-programming/01': {
    title: 'Class 01: Welcome to C Programming | Lugaish',
    description: 'Discover why C is the foundation of computing, learn about Dennis Ritchie and Bell Labs, and run your first C program in English.',
  },
  '/learn/java-programming': {
    title: 'Java Programming Course | Lugaish Learning Portal',
    description: 'Master Java programming from scratch with instructor Tanvir Ahmad. Learn class structure, printing rules, and practice in our interactive Java Lab.',
    keywords: 'Java programming, learn Java, Java language, Java course, Lugaish, coding for beginners',
  },
  '/learn/java-programming/01': {
    title: 'Class 01: Java Basics & Printing Fundamentals | Lugaish',
    description: 'Understand Java class structure, the main method, and how System.out.println() prints whatever is inside double quotes.',
  },
  '/learn/java-programming/02': {
    title: 'Class 02: Operators, Precedence & Pattern Printing | Lugaish',
    description: 'Master Java arithmetic operators, operator precedence hierarchy, print vs println, and pattern designs with Tanvir Ahmad.',
  },
  '/learn/java': {
    title: 'Java Programming Course | Lugaish Learning Portal',
    description: 'Master Java programming from scratch with instructor Tanvir Ahmad. Interactive Java Lab with sequential progress.',
  },
  '/learn/web-development/html': {
    title: 'Web Development — HTML in Bangla | Lugaish',
    description: 'Seven beginner HTML video lessons in Bangla, from your first tag to a portfolio website.',
  },
  '/learn/web-development/html/00': {
    title: 'Day 0: Why Learn Web Development When AI Can Build Websites? | Lugaish',
    description: 'Welcoming video & orientation for Web Development in Bangla: Ready for a new journey.',
  },
  '/learn/web-development/html/day-1': {
    title: 'Day 1: What Is HTML? Explained in 30 Seconds | Lugaish',
    description: 'Quick concept video explaining HTML fundamentals in 30 seconds for Web Development Day 1.',
  },
  '/learn/web-development/html/css-1': {
    title: 'CSS Introduction · Video 1 | Web Development | Lugaish',
    description: 'Start learning CSS after completing HTML: style and design modern web pages.',
  },
  '/signup': {
    title: 'Join Lugaish | Your Learning Campus',
    description: 'Create your Lugaish account with Google for your learning profile and study tools.',
    keywords: 'Lugaish signup, AI English learning signup, AI Arabic learning signup',
  },
  '/login': {
    title: 'Sign In to Lugaish | Your Learning Campus',
    description: 'Sign in to Lugaish and return to your learning profile, study plans and campus.',
    keywords: 'Lugaish login, AI language learning login',
  },
  '/pricing': {
    title: 'Lugaish Plans | AI-Powered English and Arabic Learning Courses',
    description: 'Explore Lugaish course plans for AI-assisted English speaking and Arabic fluency practice.',
    keywords: 'AI English course plans, AI Arabic course plans, language learning pricing',
  },
  '/architects': {
    title: 'Lugaish Architects | Language Learning Team',
    description: 'Meet the team shaping Lugaish lessons, learning journeys, and language practice experiences.',
    keywords: 'Lugaish team, language learning team',
  },
};

function setMeta(name, content, attribute = 'name') {
  if (!content) return;

  let element = document.head.querySelector(`meta[${attribute}="${name}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, name);
    document.head.appendChild(element);
  }

  element.setAttribute('content', content);
}

function setLink(rel, href) {
  let element = document.head.querySelector(`link[rel="${rel}"]`);
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', rel);
    document.head.appendChild(element);
  }

  element.setAttribute('href', href);
}

function setStructuredData(data) {
  const id = 'lugaish-structured-data';
  let element = document.getElementById(id);
  if (!element) {
    element = document.createElement('script');
    element.id = id;
    element.type = 'application/ld+json';
    document.head.appendChild(element);
  }

  element.textContent = JSON.stringify(data);
}

function getSeoForPath(pathname) {
  if (pathname === '/learn/arabic' || pathname.startsWith('/learn/arabic/')) {
    return {
      title:'Arabic Year · 156 Classes in Four Levels | Lugaish',
      description:'বাংলা সহায়তায় মানক আরবি:৫২ সপ্তাহে ১৫৬ ক্লাস, বর্ণ থেকে কথোপকথন, পাঠ বোঝা ও আরবিতে প্রশ্নের উত্তর তৈরি। Madinah-inspired original lessons and practice.',
      keywords:'learn Arabic, Arabic in Bangla, Madinah Arabic, আরবি শিক্ষা, আরবি কোর্স, Arabic reading and speaking, Lugaish',
    };
  }
  if (pathname === '/learn/ielts' || pathname.startsWith('/learn/ielts/')) {
    return {
      title: 'IELTS Studio · 60 Classes, Four Skills | Lugaish',
      description: 'An eight-week IELTS Academic practice course: 15 classes each in Speaking, Listening, Reading and Writing, with original exercises, audio, timed tasks and saved progress.',
      keywords: 'IELTS Academic, IELTS practice course, speaking, listening, reading, writing, Lugaish',
    };
  }
  if (pathname.startsWith('/upcoming/')) {
    const course = upcomingCourses.find(item => pathname === `/upcoming/${item.id}`);
    if (course) return { title: `${course.title} — Coming Soon | Lugaish`, description: course.description };
  }
  if (pathname.startsWith('/course/english')) {
    return {
      title: 'AI English Speaking Course | Lugaish',
      description: 'Build English speaking confidence with AI-guided practice, daily lessons, interview preparation, and progress tracking on Lugaish.',
      keywords: 'AI English learning, English speaking course, learn English online, daily English lessons',
    };
  }

  if (pathname.startsWith('/course/arabic')) {
    return {
      title: 'AI Arabic Learning Course | Lugaish',
      description: 'Learn Arabic through AI-assisted practice, focused daily lessons, pronunciation support, and structured progress on Lugaish.',
      keywords: 'AI Arabic learning, Arabic course, learn Arabic online, daily Arabic lessons',
    };
  }

  return ROUTE_SEO[pathname] ?? DEFAULT_SEO;
}

export function SEO() {
  const { pathname } = useLocation();

  useEffect(() => {
    const seo = { ...DEFAULT_SEO, ...getSeoForPath(pathname) };
    const canonicalPath = pathname === '/' ? '' : pathname;
    const canonicalUrl = `${SITE_URL}${canonicalPath}`;

    document.title = seo.title;
    setMeta('description', seo.description);
    setMeta('keywords', seo.keywords);
    setMeta('robots', 'index, follow');
    setMeta('theme-color', '#020617');
    setLink('canonical', canonicalUrl);

    setMeta('og:type', 'website', 'property');
    setMeta('og:site_name', 'Lugaish', 'property');
    setMeta('og:title', seo.title, 'property');
    setMeta('og:description', seo.description, 'property');
    setMeta('og:url', canonicalUrl, 'property');
    setMeta('og:image', seo.image, 'property');

    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:title', seo.title);
    setMeta('twitter:description', seo.description);
    setMeta('twitter:image', seo.image);

    setStructuredData({
      '@context': 'https://schema.org',
      '@type': 'EducationalOrganization',
      name: 'Lugaish',
      url: SITE_URL,
      description: DEFAULT_SEO.description,
      founder: {
        '@type': 'Person',
        name: 'Tanvir Ahmad',
        jobTitle: 'Web Developer',
      },
      author: {
        '@type': 'Person',
        name: 'Tanvir Ahmad',
      },
      sameAs: [],
      offers: {
        '@type': 'Offer',
        category: 'Web development',
        availability: 'https://schema.org/InStock',
      },
      teaches: ['Web development', 'HTML'],
    });
  }, [pathname]);

  return null;
}
