/** A role in the picker; ids read from `<option value>` are strings, ids from the API numbers (compared with ==). */
export interface RoleOption {
  id: number | string;
  name: string;
}

/**
 * The two-list role picker of the create/edit user forms (CreateUserController / EditUserController `addRole` and
 * `removeRole`): moves the roles whose ids are selected in one `<select multiple>` to the other list. The loops keep
 * the legacy order of operations (for…in over arrays that shrink while they are walked), so the result is the same.
 */
export class RolePicker {
  /** Ids selected in the "available" list. */
  available: (number | string)[] = [];
  /** Ids selected in the "selected" list. */
  selected: (number | string)[] = [];
  selectedRoles: RoleOption[] = [];
  availableRoles: RoleOption[] = [];

  addRole(): void {
    for (const i in this.available) {
      for (const j in this.availableRoles) {
        if (this.availableRoles[j].id == this.available[i]) {
          this.selectedRoles.push({ id: this.available[i], name: this.availableRoles[j].name });
          this.availableRoles.splice(+j, 1);
        }
      }
    }
    for (const i in this.available) {
      for (const j in this.selectedRoles) {
        if (this.selectedRoles[j].id == this.available[i]) {
          this.available.splice(+i, 1);
        }
      }
    }
  }

  removeRole(): void {
    for (const i in this.selected) {
      for (const j in this.selectedRoles) {
        if (this.selectedRoles[j].id == this.selected[i]) {
          this.availableRoles.push({ id: this.selected[i], name: this.selectedRoles[j].name });
          this.selectedRoles.splice(+j, 1);
        }
      }
    }
    for (const i in this.selected) {
      for (const j in this.availableRoles) {
        if (this.availableRoles[j].id == this.selected[i]) {
          this.selected.splice(+i, 1);
        }
      }
    }
  }
}
