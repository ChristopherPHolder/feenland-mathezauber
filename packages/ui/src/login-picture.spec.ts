import { TestBed } from '@angular/core/testing';
import { LOGIN_PICTURES, LoginPicture, type LoginPictureName } from './login-picture';

function render(picture: LoginPictureName, label = '') {
  const fixture = TestBed.createComponent(LoginPicture);
  fixture.componentRef.setInput('picture', picture);
  fixture.componentRef.setInput('label', label);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('LoginPicture', () => {
  it('draws twelve different pictures', () => {
    const drawings = LOGIN_PICTURES.map((picture) =>
      [...render(picture).querySelectorAll('path')].map((path) => path.getAttribute('d')).join(),
    );
    expect(LOGIN_PICTURES).toHaveLength(12);
    expect(new Set(drawings).size).toBe(12);
  });

  it('is an image with a name, or hidden decoration without one', () => {
    const named = render('cat', 'Cat').querySelector('svg');
    expect(named?.getAttribute('role')).toBe('img');
    expect(named?.getAttribute('aria-label')).toBe('Cat');
    const plain = render('cat').querySelector('svg');
    expect(plain?.getAttribute('aria-hidden')).toBe('true');
    expect(plain?.getAttribute('role')).toBeNull();
  });
});
