'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from '@/components/Link';
import PageWrapper from '@/components/PageWrapper';
import PageHero from '@/components/PageHero';

interface Course {
  code: string;
  name: string;
  semesters: string;
  level: 'undergraduate' | 'graduate';
}

const uciCourses: Course[] = [
  { code: 'EECS 70A', name: 'Network Analysis', semesters: 'Spring 2020\u20132025', level: 'undergraduate' },
  { code: 'EECS 270A', name: 'Advanced Analog Circuits', semesters: 'Fall 2020\u20132025', level: 'graduate' },
  { code: 'EECS 270AP', name: 'Advanced Analog Circuits M.Eng', semesters: 'Fall 2020', level: 'graduate' },
  { code: 'EECS 270E', name: 'mm-Wave and THz Circuits', semesters: 'Winter 2020\u20132025', level: 'graduate' },
  { code: 'EECS 298', name: 'mm-Wave and THz Circuits Special Topics', semesters: 'Fall 2019', level: 'graduate' },
];

const cornellCourses: Course[] = [
  { code: 'ECE 5790', name: 'Advanced High-Speed and RF ICs', semesters: 'Spring 2014', level: 'graduate' },
];

/** A course list as rows of one panel: code, title, level, terms. */
function CourseList({ courses }: { courses: Course[] }) {
  return (
    <motion.ul
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-30px' }}
      transition={{ duration: 0.5 }}
      className="glass-ios rounded-2xl divide-y divide-panel-line"
    >
      {courses.map((course) => (
        <li
          key={course.code}
          className="grid grid-cols-[6.5rem_1fr] gap-x-4 gap-y-1 px-5 py-4 sm:grid-cols-[7rem_1fr_8rem_11rem] sm:items-baseline sm:px-6"
        >
          <span className="font-semibold tabular-nums text-eng-blue">{course.code}</span>
          <span className="font-medium text-gray-800">{course.name}</span>
          <span className="col-start-2 text-sm text-gray-500 sm:col-start-auto">
            {course.level === 'graduate' ? 'Graduate' : 'Undergraduate'}
          </span>
          <span className="col-start-2 text-sm tabular-nums text-gray-500 sm:col-start-auto">{course.semesters}</span>
        </li>
      ))}
    </motion.ul>
  );
}

function Institution({ logo, logoAlt, name, role }: { logo: string; logoAlt: string; name: string; role: string }) {
  return (
    <div className="flex items-center gap-4 mb-6">
      <Image src={logo} alt={logoAlt} width={48} height={48} className="w-12 h-12 rounded-xl object-contain" />
      <div>
        <h2 className="text-2xl font-bold text-eng-blue">{name}</h2>
        <p className="text-gray-500">{role}</p>
      </div>
    </div>
  );
}

export default function TeachingPage() {
  return (
    <PageWrapper>
      {/* Hero */}
      <PageHero title="Teaching" subtitle="Courses taught at UC Irvine and Cornell University" pattern="ic-layout" />

      <section className="py-16 bg-slate-warm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-14">
          <div>
            <Institution
              logo="/images/teaching/uci-logo.png"
              logoAlt="UC Irvine logo"
              name="University of California, Irvine"
              role="Associate Professor, EECS Department"
            />
            <CourseList courses={uciCourses} />
          </div>
          <div>
            <Institution
              logo="/images/teaching/cornell-logo.png"
              logoAlt="Cornell University logo"
              name="Cornell University"
              role="Instructor, ECE Department"
            />
            <CourseList courses={cornellCourses} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-eng-blue">For the classroom</h2>
            <p className="mt-3 leading-relaxed text-gray-700">
              Eleven small experiments show the ideas behind mm-wave and terahertz chips, from the first wave to the finished circuit. They run in the browser, need no formulas, and are free to use in class.
            </p>
            <p className="mt-4"><Link href="/topics" className="link-more">Open the experiments</Link></p>
          </div>
        </div>
      </section>
    </PageWrapper>
  );
}
