import { TestBed } from '@angular/core/testing';

import { Geometries } from './geometries';

describe('Geometry', () => {
  let service: Geometries;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Geometries);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
