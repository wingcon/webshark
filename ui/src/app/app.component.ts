import {
  Component,
  ChangeDetectionStrategy,
  AfterViewInit
} from '@angular/core';

import { ThemeService } from '@app/services/theme.service';
import { EmbeddedCaptureService } from '@app/services/embedded-capture.service';

@Component({
  selector: 'app-root',
  template: `<router-outlet></router-outlet>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class AppComponent implements AfterViewInit {
  constructor(
    _theme: ThemeService,
    private readonly embeddedCaptureService: EmbeddedCaptureService
  ) {}

  ngAfterViewInit(): void {
    this.embeddedCaptureService.initialize();
  }
}