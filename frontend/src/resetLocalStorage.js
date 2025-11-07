// This script will reset the localStorage and force a hard refresh
localStorage.clear();
console.log('Local storage cleared');
window.location.href = '/login';
console.log('Redirecting to login page...'); 