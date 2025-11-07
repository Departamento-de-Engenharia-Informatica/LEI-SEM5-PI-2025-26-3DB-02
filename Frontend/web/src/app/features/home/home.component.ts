import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  standalone: true,
  selector: 'app-home',
  imports: [RouterModule],
  template: `
    <section class="hero">
      <div class="overlay">
        <h1>APBA SmartPort</h1>
        <p>Coordination of maritime operations & resource allocation</p>
        <a routerLink="/app/vessel-visits" class="cta">View Vessel Visits</a>
      </div>
    </section>
    <div class="three-wrap">
      <iframe src="/assets/three-port/index.html" title="3D Port" class="three-iframe"></iframe>
    </div>
  `,
  styles: [`
    :host { display:block; }
    .hero{
      position:relative; height:58vh;
      background: url('/assets/image/port.png') center/cover no-repeat;
    }
    .hero .overlay{
      position:absolute; inset:0; display:grid; place-items:center;
      text-align:center; background:linear-gradient(to bottom, rgba(0,0,0,.35), rgba(0,0,0,.45));
      color:#fff; padding:2rem;
    }
    .hero h1{ font-size: clamp(2rem, 4vw, 4rem); letter-spacing:.5px; margin:0 0 .5rem }
    .hero p{ opacity:.9; margin:0 0 1.25rem }
    .cta{
      display:inline-block; padding:.8rem 1.2rem; border-radius:.75rem;
      background:#1d4ed8; color:#fff; text-decoration:none; font-weight:600;
    }
    .cta:hover{ background:#1e40af }

    .three-wrap{ background:#0b1b2a; padding:0; }
    .three-iframe{ width:100%; height:70vh; border:0; display:block; }
  `]
})
export class HomeComponent {}
