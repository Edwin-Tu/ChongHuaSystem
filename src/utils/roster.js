import { GROUPS } from '../constants.js';

export function isGroupedRoster(list) {
  return Array.isArray(list) && list.length > 0 && list.length <= 100
    && list.every(member => member && GROUPS.includes(member.group)
      && typeof member.name === 'string' && member.name.trim() && member.name.length <= 100)
    && new Set(list.map(member => member.name)).size === list.length;
}

export function groupedRoster(roster) {
  return GROUPS.map(group => ({
    group,
    members: roster.filter(member => member.group === group),
  }));
}
