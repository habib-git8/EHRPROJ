export const AUTH_KEY = "ehr_token";
export const USER_KEY = "ehr_user";
export const ROLE_KEY = "ehr_role";

export function saveSession({ token, userId, role }) {
  localStorage.setItem(AUTH_KEY, token);
  localStorage.setItem(USER_KEY, userId);
  localStorage.setItem(ROLE_KEY, role);
}

export function clearSession() {
  localStorage.removeItem(AUTH_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(ROLE_KEY);
}

export function getToken() {
  return localStorage.getItem(AUTH_KEY);
}
export function getUser() {
  return localStorage.getItem(USER_KEY);
}
export function getRole() {
  return localStorage.getItem(ROLE_KEY);
}

export function isAuthed() {
  return Boolean(getToken());
}
