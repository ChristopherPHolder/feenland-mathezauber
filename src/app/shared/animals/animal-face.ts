import { Component, computed, input } from '@angular/core';
import { ANIMAL_LOOKS, AnimalKind } from './animals';

/** An animal's flat face in its own colours, for plates, labels and collections. */
@Component({
  selector: 'app-animal-face',
  template: `<svg viewBox="0 0 40 40" aria-hidden="true">
    @switch (look().ears) {
      @case ('long') {
        <ellipse cx="13" cy="9" rx="4" ry="9" [attr.fill]="look().fur" />
        <ellipse cx="27" cy="9" rx="4" ry="9" [attr.fill]="look().fur" />
        <ellipse cx="13" cy="10" rx="2" ry="6" [attr.fill]="look().dark" opacity="0.6" />
        <ellipse cx="27" cy="10" rx="2" ry="6" [attr.fill]="look().dark" opacity="0.6" />
      }
      @case ('round') {
        <circle cx="9" cy="12" r="6" [attr.fill]="earColour()" />
        <circle cx="31" cy="12" r="6" [attr.fill]="earColour()" />
        <circle cx="9" cy="12" r="3" [attr.fill]="look().dark" opacity="0.7" />
        <circle cx="31" cy="12" r="3" [attr.fill]="look().dark" opacity="0.7" />
      }
      @case ('pointy') {
        <path d="M6 18 9 3 18 12z" [attr.fill]="look().fur" />
        <path d="M34 18 31 3 22 12z" [attr.fill]="look().fur" />
        <path d="M9 7 10 13 14 12z" [attr.fill]="look().dark" />
        <path d="M31 7 30 13 26 12z" [attr.fill]="look().dark" />
      }
      @case ('floppy') {
        <path d="M17 11Q9 4 3 8q0 8 6 12z" [attr.fill]="look().fur" />
        <path d="M23 11Q31 4 37 8q0 8-6 12z" [attr.fill]="look().fur" />
        <path d="M13 12Q9 8 5 10q1 5 4 7z" [attr.fill]="look().dark" opacity="0.7" />
        <path d="M27 12q4-4 8-2-1 5-4 7z" [attr.fill]="look().dark" opacity="0.7" />
      }
      @case ('tufts') {
        <path d="M7 15 8 4 16 11z" [attr.fill]="look().fur" />
        <path d="M33 15 32 4 24 11z" [attr.fill]="look().fur" />
      }
      @case ('tiny') {
        <circle cx="10" cy="11" r="3.5" [attr.fill]="look().dark" />
        <circle cx="30" cy="11" r="3.5" [attr.fill]="look().dark" />
      }
    }
    @if (kind() === 'lion') {
      <path
        d="M20 3l4 4 5-2 2 5 6 1-1 6 4 4-4 4 1 6-6 1-2 5-5-2-4 4-4-4-5 2-2-5-6-1 1-6-4-4 4-4-1-6 6-1 2-5 5 2z"
        [attr.fill]="look().dark"
      />
    } @else if (kind() === 'cow') {
      <path d="M12 11Q8 7 10 2q4 2 6 7zM28 11q4-4 2-9-4 2-6 7z" fill="#e6d3b0" />
    }
    @if (kind() === 'hedgehog') {
      <path
        d="M3 24 6 12 10 16 13 6 17 12 20 3 23 12 27 6 30 16 34 12 37 24z"
        [attr.fill]="look().dark"
      />
    }
    <circle cx="20" cy="23" r="14" [attr.fill]="look().fur" />
    @if (kind() === 'badger') {
      <path d="M17 9h6v28h-6z" [attr.fill]="look().light" />
      <path
        d="M10 14q-2 8 2 14M30 14q2 8-2 14"
        [attr.stroke]="look().dark"
        stroke-width="4"
        fill="none"
      />
    }
    @if (kind() === 'raccoon') {
      <path
        d="M7.5 19q12.5 -5 25 0l-1.5 5.500q-6 2.5-9.5 -1.500h-3q-3.5 4-9.5 1.500z"
        [attr.fill]="look().dark"
      />
    } @else if (kind() === 'panda') {
      <ellipse cx="13.5" cy="20.5" rx="4.3" ry="5" [attr.fill]="look().dark" />
      <ellipse cx="26.5" cy="20.5" rx="4.3" ry="5" [attr.fill]="look().dark" />
    }
    @if (kind() === 'lamb') {
      <circle cx="13" cy="12" r="5" fill="#fffdf8" />
      <circle cx="20" cy="10" r="5" fill="#fffdf8" />
      <circle cx="27" cy="12" r="5" fill="#fffdf8" />
    }
    @if (kind() === 'cow') {
      <path d="M24 10q9 1 9.500 10-1 7-6 7-6-1-6-8 0-6 2.500-9z" [attr.fill]="look().dark" />
      <circle cx="25.5" cy="20" r="3.2" fill="#fff" />
    } @else if (kind() === 'penguin') {
      <path
        d="M20 17q-3-5-7-3-5 3-3.500 9 2 9 10.500 11 8.500-2 10.500-11 1.500-6-3.500-9-4-2-7 3z"
        [attr.fill]="look().light"
      />
    }
    @if (look().snout !== 'disc') {
      <ellipse cx="20" cy="29" rx="8" ry="6" [attr.fill]="look().light" />
    }
    @if (look().snout === 'disc') {
      <ellipse cx="20" cy="27" rx="6.5" ry="4.6" fill="#f08ba3" />
      <ellipse cx="17.6" cy="27" rx="1.2" ry="1.8" fill="#8c3450" />
      <ellipse cx="22.4" cy="27" rx="1.2" ry="1.8" fill="#8c3450" />
      <path d="M17 33.500q3 1.800 6 0" stroke="#8c3450" stroke-width="1.3" fill="none" />
    } @else if (look().snout === 'beak') {
      <path d="M15 26h10l-5 6z" [attr.fill]="look().dark" />
    } @else if (look().snout === 'wide') {
      <path d="M12 29q8 6 16 0" stroke="#2f3a2a" stroke-width="1.8" fill="none" />
    } @else {
      <ellipse cx="20" cy="26.5" rx="2.4" ry="1.8" fill="#2a1d16" />
      <path d="M17.5 30q2.5 2 5 0" stroke="#2a1d16" stroke-width="1.3" fill="none" />
    }
    @if (kind() === 'frog') {
      <circle cx="13" cy="12" r="5.5" [attr.fill]="look().fur" />
      <circle cx="27" cy="12" r="5.5" [attr.fill]="look().fur" />
      <circle cx="13" cy="12" r="2.4" fill="#1e140d" />
      <circle cx="27" cy="12" r="2.4" fill="#1e140d" />
    } @else if (kind() === 'owl') {
      <circle cx="14" cy="20" r="5" fill="#fff6e0" />
      <circle cx="26" cy="20" r="5" fill="#fff6e0" />
      <circle cx="14" cy="20" r="2.4" fill="#1e140d" />
      <circle cx="26" cy="20" r="2.4" fill="#1e140d" />
    } @else if (kind() === 'raccoon' || kind() === 'panda') {
      <circle cx="14.5" cy="20" r="2.6" fill="#fff" />
      <circle cx="25.5" cy="20" r="2.6" fill="#fff" />
      <circle cx="14.8" cy="20.2" r="1.7" fill="#1e140d" />
      <circle cx="25.2" cy="20.2" r="1.7" fill="#1e140d" />
    } @else {
      <circle cx="14.5" cy="20" r="2.2" fill="#1e140d" />
      <circle cx="25.5" cy="20" r="2.2" fill="#1e140d" />
      <circle cx="15.2" cy="19.2" r="0.7" fill="#fff" />
      <circle cx="26.2" cy="19.2" r="0.7" fill="#fff" />
    }
    <circle cx="10.5" cy="26" r="2.4" fill="#f29a8f" opacity="0.55" />
    <circle cx="29.5" cy="26" r="2.4" fill="#f29a8f" opacity="0.55" />
  </svg>`,
  styles: `
    :host {
      display: inline-block;
      width: 32px;
      height: 32px;
      flex: none;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
  `,
})
export class AnimalFace {
  readonly kind = input.required<AnimalKind>();
  protected readonly look = computed(() => ANIMAL_LOOKS[this.kind()]);
  /** A panda's round ears are black outside too. */
  protected readonly earColour = computed(() =>
    this.kind() === 'panda' ? this.look().dark : this.look().fur,
  );
}
