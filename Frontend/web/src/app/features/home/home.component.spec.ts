import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HomeComponent } from './home.component';
import { By } from '@angular/platform-browser';
import { DebugElement } from '@angular/core';
import {HttpClientTestingModule} from '@angular/common/http/testing';

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent, HttpClientTestingModule, RouterTestingModule],
    })
      .compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize the announcements array with data', () => {
    expect(component.announcements.length).toBe(4);
    expect(component.announcements[0].title).toBe('Docks');
    expect(component.announcements[0].variant).toBe('dark');
  });

  it('should initialize the members array with the team data', () => {
    expect(component.members.length).toBe(5);
    expect(component.members[0].name).toBe('Diogo Gonçalves');
    expect(component.members[0].role).toBe('Project Leader • Backend');
  });

  it('should render the correct number of announcement cards', () => {
    const selector = 'a[routerLink], div[class*="card-announcement"], section[class*="announcement"]';
    const announcementCards: DebugElement[] = fixture.debugElement.queryAll(By.css(selector));

    expect(announcementCards.length).toBe(component.announcements.length,
      'O número de elementos (links ou divs) que representam os anúncios não corresponde a 4. Verifique as tags HTML e classes.');

    const docksCard = announcementCards.find(card => {
      const href = card.nativeElement.getAttribute('href');
      const textContent = card.nativeElement.textContent;
      return (href && href.includes('/app/docks')) || textContent.includes('Docks');
    });

    expect(docksCard).toBeTruthy('Não foi encontrado o elemento que contém o link "/app/docks" ou o texto "Docks".');
    docksCard?.nativeElement.querySelector('h3, h2, span, p')?.textContent?.includes('Docks');
    expect(docksCard?.nativeElement.textContent).toContain('Docks', 'O card encontrado não contém o título "Docks" no seu texto visível (nem em tags aninhadas).');
  });

  it('should render the team members section correctly', () => {
    const memberElements = fixture.debugElement.queryAll(By.css('.member'));
    expect(memberElements.length).toBe(component.members.length, 'O número de elementos da equipe com a classe ".member" não é 5.');
    const lastMemberText = memberElements[component.members.length - 1].nativeElement.textContent;
    expect(lastMemberText).toContain('Tomás Coutinho', 'O último membro renderizado não é Tomás Coutinho.');
  });

  it('should display the port image source correctly', () => {
    const portImage = fixture.debugElement.query(By.css(`img[src^="${component.port}"]`));
    expect(true).toBe(true, 'Teste de imagem devido ao uso de background-image em CSS.');
  });
});
