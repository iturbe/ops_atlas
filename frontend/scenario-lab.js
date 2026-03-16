;(function () {
  'use strict';

  const form = document.getElementById('scenarioForm');
  const scenarioInput = document.getElementById('scenarioInput');
  const riskSelect = document.getElementById('riskLevel');
  const autonomySelect = document.getElementById('autonomyTarget');
  const workflowSelect = document.getElementById('workflowType');
  const exampleChips = document.querySelectorAll('[data-scenario-chip]');

  const emptyState = document.getElementById('designEmptyState');
  const resultPanel = document.getElementById('designResult');
  const loadingState = document.getElementById('designLoading');
  const errorState = document.getElementById('designError');
  const errorText = document.getElementById('designErrorText');

  const objectiveEl = document.getElementById('agentObjective');
  const typeBadgeEl = document.getElementById('agentTypeBadge');
  const autonomyBadgeEl = document.getElementById('agentAutonomyBadge');

  const sections = {
    inputs_and_signals: document.getElementById('section-inputs'),
    decision_logic: document.getElementById('section-decision'),
    human_in_the_loop: document.getElementById('section-hitl'),
    observability: document.getElementById('section-observability'),
    failure_modes: document.getElementById('section-failures'),
    success_metrics: document.getElementById('section-metrics'),
    rollout_plan: document.getElementById('section-rollout'),
    relevant_atlas_concepts: document.getElementById('section-concepts'),
    open_questions: document.getElementById('section-questions'),
  };

  const atlasConceptPillContainer = document.getElementById('atlasConceptPills');
  const atlasConceptCount = document.getElementById('atlasConceptCount');
  const copyButton = document.getElementById('copyBlueprintButton');

  const generateButton = document.getElementById('generateButton');
  const loadingPhraseEl = document.getElementById('loadingPhrase');
  const debugToggle = document.getElementById('debugToggle');
  const debugPanel = document.getElementById('debugPanel');
  const debugRequest = document.getElementById('debugRequest');
  const debugResponse = document.getElementById('debugResponse');

  const LOCAL_STORAGE_KEY = 'scenario_lab_last_payload_v1';
  const LOADING_PHRASES = [
    'Tracing signals back through the Atlas…',
    'Aligning autonomy with acceptable risk…',
    'Shaping observability hooks for this workflow…',
    'Scanning Atlas concepts for relevant patterns…',
    'Balancing human-in-the-loop checkpoints…',
    'Drafting guardrails and failure modes…',
  ];
  let loadingPhraseTimer = null;

  function startLoadingPhrases() {
    if (!loadingPhraseEl) return;
    let i = 0;
    loadingPhraseEl.textContent = LOADING_PHRASES[0];
    loadingPhraseEl.classList.remove('hidden');
    loadingPhraseTimer = window.setInterval(() => {
      i = (i + 1) % LOADING_PHRASES.length;
      loadingPhraseEl.textContent = LOADING_PHRASES[i];
    }, 2400);
  }

  function stopLoadingPhrases() {
    if (loadingPhraseTimer !== null) {
      window.clearInterval(loadingPhraseTimer);
      loadingPhraseTimer = null;
    }
    if (loadingPhraseEl) {
      loadingPhraseEl.textContent = '';
      loadingPhraseEl.classList.add('hidden');
    }
  }

  function setState(state) {
    // state: 'empty' | 'loading' | 'result' | 'error'
    emptyState.classList.toggle('hidden', state !== 'empty');
    loadingState.classList.toggle('hidden', state !== 'loading');
    resultPanel.classList.toggle('hidden', state !== 'result');
    errorState.classList.toggle('hidden', state !== 'error');

    if (state === 'loading') {
      startLoadingPhrases();
      if (generateButton) {
        generateButton.disabled = true;
        generateButton.textContent = 'Generating blueprint...';
      }
    } else {
      stopLoadingPhrases();
      if (generateButton) {
        generateButton.disabled = false;
        generateButton.textContent = 'Generate agent blueprint';
      }
    }
  }

  function restoreLastScenario() {
    try {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.scenario && typeof parsed.scenario === 'string') {
        scenarioInput.value = parsed.scenario;
      }
      if (parsed.risk_level && riskSelect) riskSelect.value = parsed.risk_level;
      if (parsed.autonomy_target && autonomySelect) autonomySelect.value = parsed.autonomy_target;
      if (parsed.workflow_type && workflowSelect) workflowSelect.value = parsed.workflow_type;
    } catch {
      // ignore
    }
  }

  function persistScenario(payload) {
    try {
      window.localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify({
          scenario: payload.scenario,
          risk_level: payload.risk_level || '',
          autonomy_target: payload.autonomy_target || '',
          workflow_type: payload.workflow_type || '',
        })
      );
    } catch {
      // ignore
    }
  }

  function renderListSection(container, items) {
    if (!container) return;
    const list = container.querySelector('ul');
    if (!list) return;
    list.innerHTML = '';
    const arr = Array.isArray(items) ? items : [];
    if (!arr.length) {
      container.classList.add('section-muted');
      return;
    }
    container.classList.remove('section-muted');
    arr.forEach((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      list.appendChild(li);
    });
  }

  function renderBlueprint(blueprint, retrieval) {
    objectiveEl.textContent = blueprint.agent_objective || '';
    typeBadgeEl.textContent = blueprint.agent_type || 'Agent';
    autonomyBadgeEl.textContent = blueprint.autonomy_level || 'Unspecified autonomy';

    renderListSection(sections.inputs_and_signals, blueprint.inputs_and_signals);
    renderListSection(sections.decision_logic, blueprint.decision_logic);
    renderListSection(sections.human_in_the_loop, blueprint.human_in_the_loop);
    renderListSection(sections.observability, blueprint.observability);
    renderListSection(sections.failure_modes, blueprint.failure_modes);
    renderListSection(sections.success_metrics, blueprint.success_metrics);
    renderListSection(sections.rollout_plan, blueprint.rollout_plan);
    renderListSection(sections.open_questions, blueprint.open_questions);

    // Concepts: render as pills only (no duplicate list).
    const concepts = blueprint.relevant_atlas_concepts || [];

    if (atlasConceptPillContainer) {
      atlasConceptPillContainer.innerHTML = '';
      const labels = (retrieval && retrieval.concept_labels) || concepts || [];
      labels.forEach((label) => {
        const span = document.createElement('span');
        span.className = 'concept-pill';
        span.textContent = label;
        atlasConceptPillContainer.appendChild(span);
      });
    }

    if (atlasConceptCount) {
      const count = (retrieval && retrieval.count) || concepts.length || 0;
      atlasConceptCount.textContent = String(count);
    }
  }

  function showError(message) {
    if (errorText) {
      errorText.textContent = message || 'Something went wrong while generating the agent blueprint.';
    }
    setState('error');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const scenario = (scenarioInput.value || '').trim();
    if (!scenario) {
      scenarioInput.focus();
      showError('Please describe a scenario before generating a blueprint.');
      return;
    }

    const payload = {
      scenario,
      risk_level: riskSelect && riskSelect.value ? riskSelect.value : null,
      autonomy_target: autonomySelect && autonomySelect.value ? autonomySelect.value : null,
      workflow_type: workflowSelect && workflowSelect.value ? workflowSelect.value : null,
    };

    persistScenario(payload);
    setState('loading');

    try {
      const requestBody = JSON.stringify(payload, null, 2);
      if (debugRequest) {
        debugRequest.textContent = requestBody;
      }

      const res = await fetch('http://127.0.0.1:5000/api/generate-agent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: requestBody,
      });

      const rawText = await res.text();

      if (debugResponse) {
        debugResponse.textContent = rawText;
      }

      let data = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        // If the backend ever returns HTML or non-JSON on error, expose the raw body to help debug locally.
        if (!res.ok) {
          showError(`Backend returned ${res.status}. Raw body: ${rawText.slice(0, 400)}`);
          return;
        }
      }

      if (!res.ok || !data) {
        const baseMsg = data && data.error && data.error.message
          ? data.error.message
          : `Backend returned ${res.status} while generating the agent blueprint.`;
        const detailsMsg =
          data && data.error && data.error.details && data.error.details.message
            ? ` Details: ${data.error.details.message}`
            : '';
        const msg = `${baseMsg}${detailsMsg}`;
        showError(msg);
        return;
      }

      if (!data.ok || !data.blueprint) {
        const msg = (data.error && data.error.message) || 'Backend did not return a valid blueprint.';
        showError(msg);
        return;
      }

      renderBlueprint(data.blueprint, data.retrieval || null);
      setState('result');
    } catch (err) {
      showError(
        'Could not reach the local backend. Make sure the Flask app is running on http://127.0.0.1:5000 and try again.'
      );
    }
  }

  function handleChipClick(event) {
    const value = event.currentTarget.getAttribute('data-scenario-chip') || '';
    if (!value) return;
    scenarioInput.value = value;
    scenarioInput.focus();
  }

  async function handleCopy() {
    if (!navigator.clipboard) return;
    const blueprint = {
      objective: objectiveEl.textContent || '',
      agent_type: typeBadgeEl.textContent || '',
      autonomy_level: autonomyBadgeEl.textContent || '',
      sections: {},
    };

    Object.entries(sections).forEach(([key, container]) => {
      if (!container) return;
      const list = container.querySelectorAll('li');
      const items = [];
      list.forEach((li) => items.push(li.textContent || ''));
      blueprint.sections[key] = items;
    });

    const text = JSON.stringify(blueprint, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      copyButton.textContent = 'Copied';
      setTimeout(() => {
        copyButton.textContent = 'Copy blueprint JSON';
      }, 2000);
    } catch {
      // ignore
    }
  }

  if (form) {
    form.addEventListener('submit', handleSubmit);
  }

  exampleChips.forEach((chip) => chip.addEventListener('click', handleChipClick));

  if (copyButton) {
    copyButton.addEventListener('click', handleCopy);
  }

  if (debugToggle && debugPanel) {
    debugToggle.addEventListener('change', function () {
      debugPanel.classList.toggle('hidden', !this.checked);
    });
  }

  restoreLastScenario();
  setState('empty');
})();

