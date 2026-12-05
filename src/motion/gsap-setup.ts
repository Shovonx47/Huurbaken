'use client';

import {useGSAP} from '@gsap/react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {SplitText} from 'gsap/SplitText';

let registered = false;

/** Registers GSAP plugins exactly once on the client. */
export function ensureGsapRegistered() {
  if (registered || typeof window === 'undefined') {
    return;
  }

  gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
  registered = true;
}

export {gsap, ScrollTrigger, SplitText, useGSAP};
