import {Component, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MeDto, MeService} from '../../core/me.service';
import {UserService} from '../users/services/user.service';
import {UserDto} from '../users/models/user.dto';
import Swal from 'sweetalert2';
import {ShippingAgentRepDto} from '../shipping-agents/reps/models/shipping-agent-rep.dto';
import {ShippingAgentRepService} from '../shipping-agents/reps/services/shipping-agent-rep.service';
import autoTable from 'jspdf-autotable';
import jsPDF from 'jspdf';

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

  async downloadData() {
    if (!this.fullUserProfile) return;

    const result = await Swal.fire({
      title: 'Select Export Format',
      text: 'How would you like to download your personal data?',
      icon: 'question',
      showCancelButton: true,
      showDenyButton: true,
      confirmButtonText: '📄 Download JSON',
      confirmButtonColor: '#2563eb',
      denyButtonText: '📕 Download PDF',
      denyButtonColor: '#dc2626',
      cancelButtonText: 'Cancel'
    });

    if (result.isDismissed) return;

    const dataToExport = this.prepareDataForExport();
    const safeUsername = (this.fullUserProfile.username || 'user').replace(/\s+/g, '_');
    const filename = `${safeUsername}_PersonalData_APBA_SmartPort`;

    if (result.isConfirmed) {
      this.generateJSON(dataToExport, filename);
    } else if (result.isDenied) {
      this.generatePDF(dataToExport, filename);
    }
  }

  private prepareDataForExport(): any {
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
    return dataExport;
  }

  private generateJSON(data: any, filename: string) {
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.json`;
    a.click();
    window.URL.revokeObjectURL(url);

    this.showSuccessToast();
  }

  private generatePDF(data: any, filename: string) {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;

    doc.setFontSize(18);
    doc.setTextColor(30, 58, 138);
    doc.text('Personal Data Report (GDPR)', 14, 20);

    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Source: ${data.source}`, 14, 26);
    doc.text(`Export Date: ${new Date(data.exportedAt).toLocaleString()}`, 14, 31);

    doc.setDrawColor(200);
    doc.line(14, 35, pageWidth - 14, 35);

    let currentY = 45;

    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text('1. Account Details', 14, currentY);

    const accountRows = [
      ['User ID (GUID)', data.id],
      ['Username', data.username],
      ['Email', data.email],
      ['Status', data.isActive ? 'Active' : 'Inactive'],
      ['Roles', data.roles ? data.roles.join(', ') : 'None']
    ];

    autoTable(doc, {
      startY: currentY + 5,
      head: [['Field', 'Value']],
      body: accountRows,
      theme: 'striped',
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 10, cellPadding: 3 }
    });

    currentY = (doc as any).lastAutoTable.finalY + 15;

    if (data.representativeProfile) {
      doc.setFontSize(14);
      doc.text('2. Representative Profile', 14, currentY);

      const repRows = [
        ['Official Name', data.representativeProfile.officialName],
        ['Citizen ID', data.representativeProfile.citizenId],
        ['Nationality', data.representativeProfile.nationality],
        ['Phone Number', data.representativeProfile.phoneNumber],
        ['Tax Number (NIF)', data.representativeProfile.taxNumber]
      ];

      autoTable(doc, {
        startY: currentY + 5,
        head: [['Field', 'Value']],
        body: repRows,
        theme: 'striped',
        headStyles: { fillColor: [22, 163, 74] },
        styles: { fontSize: 10, cellPadding: 3 }
      });

    }

    doc.setFontSize(8);
    doc.setTextColor(150);
    const footerText = 'This document contains confidential personal data. Generated automatically by APBA SmartPort.';
    doc.text(footerText, 14, doc.internal.pageSize.height - 10);
    doc.save(`${filename}.pdf`);
    this.showSuccessToast();
  }

  private showSuccessToast() {
    Swal.fire({
      icon: 'success',
      title: 'Download Started',
      text: 'Check your downloads folder.',
      timer: 3000,
      showConfirmButton: false,
      toast: true,
      position: 'top-end'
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
