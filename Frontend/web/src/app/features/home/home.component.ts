import {Component} from '@angular/core';
import {RouterLink} from '@angular/router';
import {NgClass, NgFor, NgIf, NgStyle} from '@angular/common';
import {InViewDirective} from '../../shared/in-view.directive';

type Member = { name: string; role: string; avatar?: string; linkedin?: string; github?: string };

type Announcement = {
  title: string;
  subtitle?: string;
  image: string;
  variant: 'dark' | 'light' | 'neutral';
  badge?: string;
  link?: string | any[];
  external?: string;
};

// @ts-ignore
@Component({
  standalone: true,
  selector: 'app-home',
  imports: [RouterLink, NgFor, NgIf, NgStyle, InViewDirective, NgClass],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent {
  port = 'assets/image/port.png';

  announcements: Announcement[] = [
    {
      title: 'Docks',
      subtitle: 'Schedule, assign and monitor dock usage with live coordination.',
      image: 'assets/image/dock.jpg',
      link: '/app/docks',
      badge: 'Updated',
      variant: 'dark' as const
    },
    {
      title: 'Storage Areas',
      subtitle: 'Manage cargo storage efficiently with space tracking and allocation tools.',
      image: 'assets/image/storage-area.webp',
      link: '/app/storage-areas',
      variant: 'neutral' as const
    },
    {
      title: 'Resources',
      subtitle: 'Coordinate cranes, vehicles and operators — all in one dashboard.',
      image: 'assets/image/resource.jpg',
      link: '/app/resources',
      variant: 'neutral' as const
    },
    {
      title: 'Operational Staff',
      subtitle: 'Track qualifications, roles and real-time availability across shifts.',
      image: 'assets/image/staff.jpg',
      link: '/app/operational-staff',
      variant: 'dark' as const,
      badge: 'Team Management'
    }
  ];

  members: Member[] = [
    {name: 'Diogo Gonçalves', role: 'Project Leader • Backend', avatar: 'assets/team/diogo.jpg', linkedin: '', github: ''},
    {name: 'Daniel Novo', role: 'Integration • UX', avatar: 'assets/team/daniel.png', linkedin: '', github: ''},
    {name: 'Rui Cordeiro', role: 'Frontend • DevOps', avatar: 'assets/team/rui.png', linkedin: '', github: ''},
    {name: 'Paulo Mendes', role: '3D Visualization • Data', avatar: 'assets/team/paulo.png', linkedin: '', github: ''},
    {name: 'Tomás Coutinho', role: 'QA • Systems Management', avatar: 'assets/team/tomas.jpg', linkedin: '', github: ''},
  ];
}
