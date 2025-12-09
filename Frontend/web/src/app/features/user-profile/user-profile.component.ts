import {Component, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MeDto, MeService} from '../../core/me.service';
import {UserService} from '../users/services/user.service';
import {UserDto} from '../users/models/user.dto';
import Swal from 'sweetalert2';
import {ShippingAgentRepDto} from '../shipping-agents/reps/models/shipping-agent-rep.dto';
import {ShippingAgentRepService} from '../shipping-agents/reps/services/shipping-agent-rep.service';

@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './user-profile.component.html',
  styleUrls: ['./user-profile.component.scss']
})
export class UserProfileComponent implements OnInit {

  me: MeDto | null = null;
  fullUserProfile: UserDto | null = null;

  repProfile: ShippingAgentRepDto | null = null;
  isRep: boolean = false;
  repLoading: boolean = false;

  loading = true;
  activeTab: string = 'personal';

  private countryCodeMap: { [key: string]: string } = {
    'portuguese': 'pt',
    'portugal': 'pt',
    'french': 'fr',
    'france': 'fr',
    'italian': 'it',
    'italy': 'it',
    'spanish': 'es',
    'spain': 'es',
    'german': 'de',
    'germany': 'de',
    'english': 'gb',
    'uk': 'gb',
    'american': 'us',
    'usa': 'us',
    'dutch': 'nl'
  };

  repPhoneNumber: string = '';
  private mockPhoneNumbers: string[] = [
    '+351 912 345 678',
    '+351 966 889 123',
    '+351 933 555 777',
    '+351 960 485 338',
    '+351 213 456 789',
    '+351 222 000 111',
    '+351 910 123 987',
    '+351 927 654 321',
    '+351 961 234 567',
    '+351 217 654 321'
  ];

  constructor(
    private meService: MeService,
    private userService: UserService,
    private repService: ShippingAgentRepService
  ) {}

  ngOnInit(): void {
    this.meService.getMeProfile().subscribe({
      next: (profileData) => {
        this.me = profileData;
        if (profileData && profileData.email) {
          this.loadFullProfile(profileData.email);
        } else {
          this.loading = false;
        }
      },
      error: (err) => {
        console.error('Erro ao carregar perfil', err);
        this.loading = false;
      }
    });
  }

  hasRole(roleName: string): boolean {
    return this.fullUserProfile?.roles?.some(r => r === roleName) ?? false;
  }

  loadFullProfile(email: string) {
    this.userService.listAll().subscribe({
      next: (users) => {
        this.fullUserProfile = users.find(u => u.email === email) || null;
        if (this.fullUserProfile) {
          this.isRep = this.fullUserProfile.roles.some(r =>
            r.toLowerCase() === 'shippingagentrepresentative'
          );
          if (this.isRep && this.fullUserProfile.username) {
            this.loadRepDetails(this.fullUserProfile.username);
          } else {
            this.loading = false;
          }
        } else {
          this.loading = false;
        }
      },
      error: (err) => {
        console.error(err);
        this.loading = false;
      }
    });
  }

  loadRepDetails(username: string) {
    this.repLoading = true;
    this.repService.getByName(username).subscribe({
      next: (reps) => {
        if (reps && reps.length > 0) {
          this.repProfile = reps[0];
          const randomIndex = Math.floor(Math.random() * this.mockPhoneNumbers.length);
          this.repPhoneNumber = this.mockPhoneNumbers[randomIndex];
        } else {
          this.repProfile = null;
        }
        this.loading = false;
        this.repLoading = false;
      },
      error: (err) => {
        console.error('Error getting representative: ', err);
        this.repProfile = null;
        this.loading = false;
        this.repLoading = false;
      }
    });
  }

  setActiveTab(tabName: string) {
    this.activeTab = tabName;
  }

  getFlagUrl(nationality: string | undefined): string | null {
    if (!nationality) return null;

    const key = nationality.toLowerCase().trim();
    const code = this.countryCodeMap[key];

    if (code) {
      return `https://flagcdn.com/w40/${code}.png`;
    }
    return null;
  }

  downloadData() {
    if (!this.fullUserProfile) return;

    const dataExport: any = {
      ...this.fullUserProfile
    };

    if (this.isRep && this.repProfile) {
      dataExport.representativeProfile = {
        officialName: `${this.repProfile.name?.firstName} ${this.repProfile.name?.lastName}`,
        citizenId: this.repProfile.citizenId,
        nationality: this.repProfile.nationality,
        taxNumber: this.repProfile.org?.entityID,
        phoneNumber: this.repPhoneNumber
      };
    }

    dataExport.exportedAt = new Date().toISOString();
    dataExport.source = 'APBA SmartPort System';
    dataExport.gdprStatement = 'This file contains all personal data stored related to this account.';

    const jsonString = JSON.stringify(dataExport, null, 2);
    const blob = new Blob([jsonString], {type: 'application/json'});
    const url = window.URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;

    const safeUsername = (this.fullUserProfile.username || 'user').replace(/\s+/g, '_');
    a.download = `${safeUsername}_PersonalData_APBA_SmartPort.json`;

    a.click();
    window.URL.revokeObjectURL(url);

    Swal.fire({
      icon: 'success',
      title: 'Data Exported',
      text: 'Your personal data has been downloaded successfully.',
      timer: 3000
    });
  }

  async requestRectification() {

    const createRow = (id: string, label: string) => `
      <div style="margin-bottom: 15px; border-bottom: 1px solid #eee; padding-bottom: 10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
          <label style="font-size: 0.85rem; font-weight: 600; color: #374151;">${label}</label>
          <div style="display:flex; align-items:center; gap:5px;">
            <input type="checkbox" id="del-${id}" class="del-check" style="cursor:pointer;">
            <label for="del-${id}" style="font-size:0.75rem; color:#dc2626; cursor:pointer; font-weight:600;">Request Delete</label>
          </div>
        </div>
        <input id="val-${id}" class="swal2-input" style="margin: 0; height: 35px; font-size: 0.9rem;" placeholder="New value (if modifying)">
      </div>
    `;

    const { value: resultDto } = await Swal.fire({
      title: 'Update or Delete Data',
      html: `
<div style="text-align: center; margin-bottom: 1rem;">
    <span style="font-size: 3rem;">⚠️</span>
  </div>

  <div style="font-size: 0.9rem; color: #6b7280; margin-bottom: 1.5rem; text-align: left;">

    <p style="text-align: center; margin-bottom: 12px;">
      To <strong>modify</strong>, enter the new value. Only fill in the fields you want to change! Leave others empty to remain identical.
    </p>

    <p style="text-align: center; margin: 0;">
      To <strong>delete</strong> the data from our records, check mark the fild "Request Delete".
    </p>

  </div>
        <div style="text-align: left;">
          ${createRow('name', 'Official Name')}
          ${createRow('phone', 'Phone Number')}
          ${createRow('email', 'Contact Email')}
          ${createRow('citizen', 'Citizen ID')}
          ${createRow('nation', 'Nationality')}
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'Submit Request',
      width: '500px',
      preConfirm: () => {
        const getFieldData = (id: string) => {
          const isDelete = (document.getElementById(`del-${id}`) as HTMLInputElement).checked;
          const value = (document.getElementById(`val-${id}`) as HTMLInputElement).value;

          if (isDelete) return { requestDeletion: true, newValue: null };
          if (value.trim() !== '') return { requestDeletion: false, newValue: value };
          return null;
        };

        return {
          userId: this.fullUserProfile?.id,
          officialName: getFieldData('name'),
          phone: getFieldData('phone'),
          email: getFieldData('email'),
          citizenId: getFieldData('citizen'),
          nationality: getFieldData('nation')
        };
      }
    });

    if (!resultDto) return;
    const { userId, ...fields } = resultDto;
    const hasData = Object.values(fields).some(val => val !== null);

    if (!hasData) {
      Swal.fire('No changes', 'You didn\'t select any action.', 'info');
      return;
    }

    this.userService.sendRectificationRequest(resultDto).subscribe({
      next: () => Swal.fire('Request Sent', 'Support has been notified of your changes/deletions.', 'success'),
      error: () => Swal.fire('Error', 'Could not send request.', 'error')
    });
  }

  requestDeletion() {
    Swal.fire({
      title: 'Are you absolutely sure?',
      html: `
        <p>You are requesting the <strong>permanent deletion</strong> of your account and personal data (Right to be Forgotten).</p>
        <p style="font-size: 0.9rem; color: #dc2626;">This action sends a legal request to our support team.</p>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, DELETE my account',
      cancelButtonText: 'Cancel',
      showLoaderOnConfirm: true,
      preConfirm: () => {
        const deletionDto = {
          userId: this.fullUserProfile?.id
        };
        return this.userService.sendDeletionRequest(deletionDto).toPromise()
          .catch(error => {
            Swal.showValidationMessage(`Request failed: ${error.error?.detail || error.message || 'Unknown error'}`);
          });
      },
      allowOutsideClick: () => !Swal.isLoading()
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire(
          'Request Logged',
          'Your request for erasure has been sent to our Data Protection Officer.',
          'success'
        );
      }
    });
  }
}
