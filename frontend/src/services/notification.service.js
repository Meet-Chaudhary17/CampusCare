import axios from './axios';

const endpoint = role => role === 'STUDENT' ? '/students/notifications' : '/staff/notifications';
export async function fetchNotificationsHistory(role) {
  return (await axios.get(endpoint(role))).data;
}
export const markRead = (role, through) => axios.patch(endpoint(role), { through });
