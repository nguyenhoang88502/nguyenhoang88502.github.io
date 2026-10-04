// Placeholder until this stage is built.

let root;

export function mount(container) {
  root = container;
}

export function render(s) {
  root.innerHTML = `<div class="card empty">Stage ${s.stage}</div>`;
}
