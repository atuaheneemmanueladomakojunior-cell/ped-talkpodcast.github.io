/* Local-time fallback windows for the PED-Talk World comments. */
(function (root) {
  'use strict';
  var HOURS = [15, 16, 17, 18, 21, 22, 23, 0];
  function getFallbackWindow(date) {
    var now = date instanceof Date ? date : new Date(date || Date.now());
    var hour = now.getHours();
    var minute = now.getMinutes();
    if (HOURS.indexOf(hour) === -1 || minute >= 30) return null;
    var group = minute < 15 ? 0 : 15;
    var day = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    return { key: day + '-' + String(hour).padStart(2, '0') + '-' + group, hour: hour, group: group };
  }
  var api = { getFallbackWindow: getFallbackWindow, hours: HOURS.slice() };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PEDTalkWorldCommentSchedule = api;
})(typeof window !== 'undefined' ? window : globalThis);
