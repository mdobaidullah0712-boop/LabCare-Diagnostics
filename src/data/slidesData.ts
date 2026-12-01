import slide1 from '../assets/slides/slide-1.jpg';
import slide2 from '../assets/slides/slide-2.jpg';
import slide3 from '../assets/slides/slide-3.jpg';
import slide4 from '../assets/slides/slide-4.jpg';
import slide5 from '../assets/slides/slide-5.jpg';
import slide6 from '../assets/slides/slide-6.jpg';
import slide7 from '../assets/slides/slide-7.jpg';

export interface SlideItem {
  id: number;
  image: string;
  title: string;
  description: string;
  tag: string;
}

export const FACILITY_SLIDES: SlideItem[] = [
  {
    id: 1,
    image: slide1,
    title: 'LabCare Reception & Patient Registration Desk',
    description: 'Modern patient welcome lounge, token management, and fast billing desk.',
    tag: 'PATIENT CARE'
  },
  {
    id: 2,
    image: slide2,
    title: 'Expert Pathologist & Doctor Consultations',
    description: 'Clinical consultation room where certified physicians review test results.',
    tag: 'CONSULTANT DOCTORS'
  },
  {
    id: 3,
    image: slide3,
    title: 'Automated Clinical Biochemistry & Hematology Analyzers',
    description: 'State-of-the-art robotic analyzers processing specimens with zero contamination.',
    tag: 'ROBOTIC AUTOMATION'
  },
  {
    id: 4,
    image: slide4,
    title: 'Precision Molecular & Serology Diagnostics',
    description: 'Certified medical technologists performing precision micropipetting and assays.',
    tag: 'HIGH PRECISION'
  },
  {
    id: 5,
    image: slide5,
    title: 'Modern Diagnostic Infrastructure & Cleanroom Laboratory',
    description: 'Comprehensive testing divisions meeting stringent ISO 15189:2022 standards.',
    tag: 'NABL ACCREDITED'
  },
  {
    id: 6,
    image: slide6,
    title: 'High-Throughput Clinical Testing Analyzers',
    description: 'Code128 barcode-tracked specimen racks and automated diagnostic instrumentation.',
    tag: 'BARCODE VERIFIED'
  },
  {
    id: 7,
    image: slide7,
    title: 'Online Instant Patient Report Download Portal',
    description: '24/7 digital access for patients to view and download reports with OTP security.',
    tag: '24/7 ONLINE ACCESS'
  }
];
