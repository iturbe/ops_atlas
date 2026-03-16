;(function () {
  'use strict';

  const timelineEl = document.getElementById('workflowTimeline');
  const loadingEl = document.getElementById('workflowLoading');
  const errorEl = document.getElementById('workflowError');

  function showLoading(show) {
    if (!loadingEl) return;
    loadingEl.classList.toggle('hidden', !show);
  }

  function showError(show) {
    if (!errorEl) return;
    errorEl.classList.toggle('hidden', !show);
  }

  function parseWorkflowMarkdown(text) {
    if (!text) return [];

    // Extract numbered list items like "1. Step ..."
    const lines = text.split(/\r?\n/);
    const steps = [];
    let current = null;

    lines.forEach((rawLine) => {
      const line = rawLine.trim();
      if (!line) return;

      const match = line.match(/^(\d+)\.\s+(.*)$/);
      if (match) {
        if (current) {
          steps.push(current);
        }
        const index = Number(match[1]);
        const body = match[2].trim();
        const title = deriveTitle(body, index);
        current = { index, title, body, extra: [] };
      } else if (current) {
        current.extra.push(line);
      }
    });

    if (current) {
      steps.push(current);
    }

    return steps;
  }

  function deriveTitle(body, index) {
    if (!body) return 'Step ' + index;
    const firstSentence = body.split(/(?<=[.?!])\s+/)[0].trim();
    if (firstSentence.length < 90) {
      return firstSentence;
    }
    return 'Step ' + index;
  }

  function createStepElement(step, position) {
    const item = document.createElement('article');
    item.className = 'workflow-step workflow-step-' + position;
    item.dataset.stepIndex = String(step.index);
    item.style.setProperty('--step-index', String(step.index));

    const badge = document.createElement('div');
    badge.className = 'workflow-step-badge';
    badge.textContent = step.index < 10 ? '0' + step.index : String(step.index);

    const content = document.createElement('div');
    content.className = 'workflow-step-content';

    const titleEl = document.createElement('h3');
    titleEl.className = 'workflow-step-title';
    titleEl.textContent = step.title;

    const bodyEl = document.createElement('p');
    bodyEl.className = 'workflow-step-body';
    bodyEl.textContent = step.body;

    content.appendChild(titleEl);
    content.appendChild(bodyEl);

    if (step.extra && step.extra.length) {
      const extraEl = document.createElement('p');
      extraEl.className = 'workflow-step-extra';
      extraEl.textContent = step.extra.join(' ');
      content.appendChild(extraEl);
    }

    item.appendChild(badge);
    item.appendChild(content);
    return item;
  }

  function renderWorkflow(steps) {
    if (!timelineEl) return;
    timelineEl.innerHTML = '';

    const spine = document.createElement('div');
    spine.className = 'workflow-spine';
    timelineEl.appendChild(spine);

    if (!steps || !steps.length) {
      const fallback = document.createElement('p');
      fallback.className = 'workflow-fallback';
      fallback.textContent =
        'Workflow steps will appear here once my_workflow.md is populated with a numbered list.';
      timelineEl.appendChild(fallback);
      return;
    }

    const container = document.createElement('div');
    container.className = 'workflow-steps';

    steps.forEach((step, i) => {
      const position = i % 2 === 0 ? 'left' : 'right';
      const el = createStepElement(step, position);
      container.appendChild(el);
    });

    timelineEl.appendChild(container);

    // Scroll-reveal animation
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('workflow-step-visible');
        });
      },
      {
        root: null,
        rootMargin: '0px 0px -15% 0px',
        threshold: 0.2,
      }
    );

    container.querySelectorAll('.workflow-step').forEach((stepEl) => observer.observe(stepEl));
  }

  async function init() {
    document.body.classList.add('home-ready');
    showLoading(true);
    showError(false);

    try {
      const res = await fetch('/data/my_workflow.md');
      if (!res.ok) {
        throw new Error('Failed to fetch my_workflow.md');
      }
      const text = await res.text();
      const steps = parseWorkflowMarkdown(text);
      showLoading(false);
      renderWorkflow(steps);
    } catch (err) {
      console.error(err);
      showLoading(false);
      showError(true);
      renderWorkflow([]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

