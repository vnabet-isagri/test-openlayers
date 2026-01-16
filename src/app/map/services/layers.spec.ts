import { TestBed } from '@angular/core/testing';

import { Layers } from './layers';

describe('Layers', () => {
  let service: Layers;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Layers);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
