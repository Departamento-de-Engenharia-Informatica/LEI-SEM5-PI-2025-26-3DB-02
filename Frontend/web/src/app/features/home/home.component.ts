import {Component} from '@angular/core';
import {RouterLink} from '@angular/router';
import {NgClass, NgFor, NgIf, NgOptimizedImage, NgStyle} from '@angular/common';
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
  imports: [RouterLink, NgFor, NgIf, NgStyle, InViewDirective, NgClass, NgOptimizedImage],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent {
  placeholder = 'assets/avatar-placeholder.png';
  port = 'assets/image/port.png';

  announcements: Announcement[] = [
    {
      title: 'Docks',
      subtitle: 'Schedule, assign and monitor dock usage with live coordination.',
      image: 'assets/ann/docks.jpg',
      link: '/app/docks',
      badge: 'Updated',
      variant: 'dark' as const
    },
    {
      title: 'Storage Areas',
      subtitle: 'Manage cargo storage efficiently with space tracking and allocation tools.',
      image: 'assets/ann/storage.jpg',
      link: '/app/storage-areas',
      variant: 'neutral' as const
    },
    {
      title: 'Resources',
      subtitle: 'Coordinate cranes, vehicles and operators — all in one dashboard.',
      image: 'assets/ann/resources.jpg',
      link: '/app/resources',
      variant: 'light' as const
    },
    {
      title: 'Operational Staff',
      subtitle: 'Track qualifications, roles and real-time availability across shifts.',
      image: 'assets/ann/staff.jpg',
      link: '/app/staffs',
      variant: 'dark' as const,
      badge: 'Team'
    }
  ];

  members: Member[] = [
    {name: 'Diogo', role: 'Project Leader • Backend', avatar: 'assets/team/diogo.jpg', linkedin: '', github: ''},
    {name: 'Daniel', role: 'Integration • UX', avatar: 'assets/team/daniel.jpg', linkedin: '', github: ''},
    {name: 'Rui', role: 'Frontend • DevOps', avatar: 'assets/team/rui.jpg', linkedin: '', github: ''},
    {name: 'Paulo', role: '3D Visualization • Data', avatar: 'assets/team/paulo.jpg', linkedin: '', github: ''},
    {name: 'Tomás', role: 'QA • Documentation', avatar: 'assets/team/tomas.jpg', linkedin: '', github: ''},
  ];
}
