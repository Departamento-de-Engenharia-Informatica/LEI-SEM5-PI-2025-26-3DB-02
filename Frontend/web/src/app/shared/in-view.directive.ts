import { Directive, ElementRef, Input, OnDestroy, OnInit, Renderer2 } from '@angular/core';

type Dir = 'up' | 'down' | 'left' | 'right';

@Directive({
  selector: '[appInView]',
  standalone: true
})
export class InViewDirective implements OnInit, OnDestroy {
  @Input('appInView') direction: Dir = 'up';
  @Input() delay = 0;
  @Input() once  = true;
  @Input() threshold = 0.15;

  private io?: IntersectionObserver;

  constructor(private el: ElementRef<HTMLElement>, private r: Renderer2) {}

  ngOnInit(): void {
    const el = this.el.nativeElement;

    this.r.addClass(el, 'reveal');
    this.r.setAttribute(el, 'data-dir', this.direction);
    if (this.delay > 0) el.style.transitionDelay = `${this.delay}ms`;

    this.io = new IntersectionObserver(
      entries => {
        for (const e of entries) {
          if (e.isIntersecting) {
            this.r.addClass(el, 'in-view');
            if (this.once) this.io?.unobserve(el);
          } else if (!this.once) {
            this.r.removeClass(el, 'in-view');
          }
        }
      },
      { threshold: this.threshold }
    );

    this.io.observe(el);
  }

  ngOnDestroy(): void {
    this.io?.disconnect();
  }
}
