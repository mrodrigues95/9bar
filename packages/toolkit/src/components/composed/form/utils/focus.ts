/** The part of a TanStack form API the focus helpers read: its id, rendered on the form element as `id={form.formId}`. */
export interface FocusableForm {
	/** The form's id, set as the `id` of its `Form` element. */
	formId: string;
}

const focusInForm = (form: FocusableForm, selector: string) =>
	// EXTERNAL(https://tanstack.com/form/latest/docs/framework/react/guides/focus-management): TanStack Form has no focus API, so query the DOM of the form rendered with `id={form.formId}`.
	document.getElementById(form.formId)?.querySelector<HTMLElement>(selector)?.focus();

/**
 * Focuses the first invalid control in the form rendered with `id={form.formId}`.
 * Pass it to `onSubmitInvalid` so a failed submit moves focus to the first error.
 */
export const focusFirstInvalidField = (form: FocusableForm) =>
	focusInForm(form, '[aria-invalid="true"]');

/** Focuses the control named `name` in the form rendered with `id={form.formId}`. */
export const focusField = (form: FocusableForm, name: string) =>
	focusInForm(form, `[name="${CSS.escape(name)}"]`);
