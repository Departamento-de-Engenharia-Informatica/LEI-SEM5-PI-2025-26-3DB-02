import { Directive, Input, TemplateRef, ViewContainerRef } from '@angular/core';
import { RoleService } from '../core/role.service';
import { Subscription } from 'rxjs';

@Directive({standalone: true, selector: '[appHasAnyRole]'})
export class HasAnyRoleDirective {
  private sub?: Subscription;
  private roles: string[] = [];

  @Input()
  set appHasAnyRole(value: string[] | string) {
    this.roles = Array.isArray(value) ? value : [value];
    this.bind();
  }

  constructor(
    private tpl: TemplateRef<any>,
    private vcr: ViewContainerRef,
    private roleSvc: RoleService
  ) {
    this.sub = this.roleSvc.roles$.subscribe(() => this.bind());
  }

  private bind() {
    this.vcr.clear();
    if (this.roles.length === 0 || this.roleSvc.hasAny(...this.roles)) {
      this.vcr.createEmbeddedView(this.tpl);
    }
  }
}
