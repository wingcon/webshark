import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { environment } from '@environments/environment';
import { WebSharkDataService } from './web-shark-data.service';

@Injectable({
  providedIn: 'root'
})
export class EmbeddedCaptureService implements OnDestroy {
  private initialized = false;
  private loading = false;
  private readonly allowedOrigin = window.location.origin;

  constructor(
    private readonly webSharkDataService: WebSharkDataService,
    private readonly zone: NgZone
  ) {}

  initialize(): void {
    if (
      !environment.embedded ||
      !environment.clientOnly ||
      this.initialized ||
      window.parent === window
    ) {
      return;
    }

    this.initialized = true;

    window.addEventListener('message', this.handleMessage);

    window.parent.postMessage(
      { type: 'webshark:ready' },
      this.allowedOrigin
    );
  }

  private readonly handleMessage = (event: MessageEvent): void => {
    if (event.origin !== this.allowedOrigin) {
      return;
    }

    if (event.source !== window.parent) {
      return;
    }

    if (event.data?.type !== 'webshark:load-capture') {
      return;
    }

    const { filename, data } = event.data;

    if (
      typeof filename !== 'string' ||
      !/\.(pcap|pcapng|cap)$/i.test(filename) ||
      filename.includes('/') ||
      filename.includes('\\') ||
      !(data instanceof ArrayBuffer) ||
      data.byteLength === 0 ||
      this.loading
    ) {
      return;
    }

    this.loading = true;

    const file = new File([data], filename, {
      type: 'application/octet-stream'
    });

    this.zone.run(async () => {
      try {
        await this.webSharkDataService.openLocalCapture(file);

        window.parent.postMessage(
          {
            type: 'webshark:capture-accepted',
            filename
          },
          this.allowedOrigin
        );
      } catch {
        window.parent.postMessage(
          {
            type: 'webshark:error',
            message: 'Could not open capture'
          },
          this.allowedOrigin
        );
      } finally {
        this.loading = false;
      }
    });
  };

  ngOnDestroy(): void {
    window.removeEventListener('message', this.handleMessage);
    this.initialized = false;
  }
}
