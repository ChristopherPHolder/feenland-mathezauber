import { Component, input } from '@angular/core';

/**
 * Nella, the moth who mends the carpets and flies them, for the flat scene. She stands on (0, 0)
 * and is about 40 wide and 40 tall.
 */
@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'g[appCarpetMoth]',
  template: `
    <svg:g [attr.transform]="oops() ? 'rotate(-10)' : null">
      <svg:path d="M-3-20C-16-38-27-30-23-19-20-12-10-12-3-15z" fill="#c9a4ee" />
      <svg:path d="M3-20C16-38 27-30 23-19 20-12 10-12 3-15z" fill="#c9a4ee" />
      <svg:path d="M-3-14C-16-13-19-4-11-2-6-1-3-6-2-10z" fill="#f4b8d6" />
      <svg:path d="M3-14C16-13 19-4 11-2 6-1 3-6 2-10z" fill="#f4b8d6" />
      <svg:circle cx="-17" cy="-23" r="3" fill="#ffe9a8" />
      <svg:circle cx="17" cy="-23" r="3" fill="#ffe9a8" />
      <svg:ellipse cx="0" cy="-8" rx="6.500" ry="8.500" fill="#fff4e0" />
      <svg:path d="M-6-9h12M-6-5h12" stroke="#e6c79c" stroke-width="2" />
      <svg:ellipse cx="0" cy="-16" rx="8.500" ry="5" fill="#ffffff" />
      <svg:circle cx="0" cy="-23" r="8" fill="#fff4e0" />
      <svg:path
        d="M-3-30q-4-8-10-7M3-30q4-8 10-7"
        fill="none"
        stroke="#8a5f3a"
        stroke-width="2"
        stroke-linecap="round"
      />
      <svg:circle cx="-3.200" cy="-23" r="2.400" fill="#2b2350" />
      <svg:circle cx="3.200" cy="-23" r="2.400" fill="#2b2350" />
      <svg:circle cx="-2.400" cy="-24" r=".8" fill="#ffffff" />
      <svg:circle cx="4" cy="-24" r=".8" fill="#ffffff" />
      <svg:circle cx="-5.500" cy="-19.500" r="1.500" fill="#f8a9b4" />
      <svg:circle cx="5.500" cy="-19.500" r="1.500" fill="#f8a9b4" />
      <svg:path
        [attr.d]="oops() ? 'M-1.500-18q1.500-1.500 3 0' : 'M-2-19q2 2.500 4 0'"
        fill="none"
        stroke="#2b2350"
        stroke-width="1.200"
        stroke-linecap="round"
      />
    </svg:g>
  `,
})
export class CarpetMoth {
  readonly oops = input(false);
}
