// Open the requested problem when following a table-of-contents or shared link.
function openProjectFromHash() {
  const id = window.location.hash.slice(1);
  if (!/^project-[1-7]$/.test(id)) return;
  const section = document.getElementById(id);
  if (section instanceof HTMLDetailsElement) {
    section.open = true;
    section.scrollIntoView({ block: 'start' });
  }
}
window.addEventListener('hashchange', openProjectFromHash);
document.querySelectorAll('.project-toc a').forEach((link) => {
  link.addEventListener('click', () => {
    const section = document.getElementById(link.hash.slice(1));
    if (section instanceof HTMLDetailsElement) section.open = true;
  });
});
openProjectFromHash();
