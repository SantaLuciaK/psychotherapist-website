document.addEventListener('DOMContentLoaded', () => {
  const groupsList = document.getElementById('groups-list');
  const loadingElement = document.getElementById('groups-loading');
  let loadedGroups = [];

  if (!groupsList) return;

  // Status and Registration Translations & CSS badge classes
  const statusConfig = {
    planned: { text: 'Планируется', class: 'badge-planned' },
    active: { text: 'Идёт', class: 'badge-active' },
    finished: { text: 'Завершена', class: 'badge-finished' }
  };

  const regConfig = {
    open: { text: 'Идёт набор', class: 'badge-open' },
    closed: { text: 'Набор закрыт', class: 'badge-closed' }
  };

  // Helper to extract initials for avatar placeholder
  const getInitials = (name) => {
    if (!name) return '??';
    const parts = name.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  // Sorting score logic
  // Priority: 
  // 1. planned + open
  // 2. active + open
  // 3. active + closed
  // 4. planned + closed
  // 5. finished
  const getStatusScore = (group) => {
    const status = group.status;
    const reg = group.registration;
    
    if (status === 'planned' && reg === 'open') return 1;
    if (status === 'active' && reg === 'open') return 2;
    if (status === 'active' && reg === 'closed') return 3;
    if (status === 'planned' && reg === 'closed') return 4;
    if (status === 'finished') return 5;
    return 6; // Fallback
  };

  // Fetch and Render groups
  fetch('assets/data/groups.json')
    .then(response => {
      if (!response.ok) {
        throw new Error('Network response was not ok');
      }
      return response.json();
    })
    .then(groups => {
      // Hide loading spinner
      if (loadingElement) {
        loadingElement.style.display = 'none';
      }

      if (groups.length === 0) {
        groupsList.innerHTML = '<p class="text-center text-muted" style="padding: 3rem 0;">На данный момент нет информации о группах.</p>';
        return;
      }

      // Sort according to priority sorting logic
      groups.sort((a, b) => {
        const scoreA = getStatusScore(a);
        const scoreB = getStatusScore(b);
        if (scoreA !== scoreB) {
          return scoreA - scoreB;
        }
        return (a.order || 0) - (b.order || 0);
      });

      // Save groups data
      loadedGroups = groups;

      // Render cards
      groups.forEach(group => {
        const card = createGroupCard(group);
        groupsList.appendChild(card);
      });

      // Attach Expand/Collapse triggers
      initExpandToggles();

      // Initialize registration form modal handlers
      initModalHandlers();
    })
    .catch(error => {
      console.error('Error loading groups:', error);
      if (loadingElement) {
        loadingElement.innerHTML = `
          <div class="text-center" style="padding: 3rem 0;">
            <i class="fa-solid fa-triangle-exclamation" style="font-size: 2.5rem; color: var(--accent); margin-bottom: 1.5rem;"></i>
            <p style="color: var(--text-main); font-weight: 500;">Не удалось загрузить информацию о группах.</p>
            <p style="font-size: 0.9rem; color: var(--text-muted); margin-top: 0.5rem;">Пожалуйста, попробуйте обновить страницу позже.</p>
          </div>
        `;
      }
    });

  // Card Creator Function
  function createGroupCard(group) {
    const cardEl = document.createElement('div');
    cardEl.className = 'group-card';
    cardEl.id = `group-${group.id}`;

    // Get configs
    const statusInfo = statusConfig[group.status] || { text: group.status, class: 'badge-finished' };
    const regInfo = regConfig[group.registration] || { text: group.registration, class: 'badge-closed' };

    // Format badge HTML
    let badgesHtml = `<span class="badge ${statusInfo.class}">${statusInfo.text}</span>`;
    if (group.status !== 'finished') {
      badgesHtml += ` <span class="badge ${regInfo.class}">${regInfo.text}</span>`;
    }
    badgesHtml += ` <span class="badge badge-format">${group.format}</span>`;

    // Leaders names for summary
    const leadersSummary = group.leaders.map(l => l.name).join(', ');

    // Target Audience items
    const audienceListHtml = group.targetAudience ? group.targetAudience.map(item => `<li>${item}</li>`).join('') : '';

    // Main Topics items
    const topicsListHtml = group.topics ? group.topics.map(item => `<li>${item}</li>`).join('') : '';

    // Work Format items
    const workFormatListHtml = group.workFormat ? group.workFormat.map(item => `<li>${item}</li>`).join('') : '';

    // Custom program items if present
    let programHtml = '';
    if (group.program) {
      const programItemsHtml = group.program.map(item => `
        <li style="display: flex; flex-direction: column; gap: 0.35rem;">
          <span style="font-weight: 600; color: var(--text-main); font-size: 1rem;">
            <span style="color: var(--accent); font-weight: 700; margin-right: 0.25rem;">${item.num}.</span> ${item.title}
          </span>
          <span style="font-size: 0.95rem; line-height: 1.6; color: var(--text-muted); padding-left: 1.25rem; display: block;">
            ${item.text}
          </span>
        </li>
      `).join('');
      
      programHtml = `
        <div class="details-block">
          <h4 class="details-block-title"><i class="fa-solid fa-compass"></i> О чем мы будем говорить</h4>
          <div class="details-text" style="margin-bottom: 1.5rem;">${group.description}</div>
          <ol class="program-meetings-list" style="list-style: none; padding: 0; display: flex; flex-direction: column; gap: 1.5rem;">
            ${programItemsHtml}
          </ol>
        </div>
      `;
    }

    // Important Notice block if present
    let noticeHtml = '';
    if (group.importantNotice) {
      const noticeParagraphsHtml = group.importantNotice.map((pText, idx, arr) => `
        <p class="details-text" style="color: var(--text-main); font-size: 0.95rem; line-height: 1.6; ${idx < arr.length - 1 ? 'margin-bottom: 0.75rem;' : 'margin-bottom: 0;'}">
          ${pText}
        </p>
      `).join('');
      
      noticeHtml = `
        <div class="details-block important-block" style="background-color: var(--accent-light); padding: 1.5rem; border-left: 4px solid var(--accent); border-radius: var(--radius-sm); margin-top: 2rem;">
          <h4 class="details-block-title" style="color: var(--accent); margin-bottom: 0.75rem; display: flex; align-items: center; gap: 0.5rem;">
            <i class="fa-solid fa-circle-exclamation"></i> Важно
          </h4>
          ${noticeParagraphsHtml}
        </div>
      `;
    }

    // Leaders cards HTML
    const leadersCardsHtml = group.leaders.map(leader => {
      const imgHtml = leader.photo 
        ? `<img src="${leader.photo}" alt="${leader.name}" class="leader-photo">`
        : `<div class="leader-avatar-placeholder">${getInitials(leader.name)}</div>`;
      
      return `
        <div class="leader-card">
          <div class="leader-img-wrapper">
            ${imgHtml}
          </div>
          <div class="leader-info">
            <h5 class="leader-name">${leader.name}</h5>
            <p class="leader-bio">${leader.description}</p>
          </div>
        </div>
      `;
    }).join('');

    // Free spots text
    let spotsAlertHtml = '';
    if (group.status !== 'finished') {
      if (group.registration === 'open') {
        spotsAlertHtml = `
          <div class="sidebar-spots-alert">
            <i class="fa-solid fa-users"></i>
            <span>Свободных мест: <strong>${group.freePlaces}</strong> из ${group.maxParticipants}</span>
          </div>
        `;
      } else {
        spotsAlertHtml = `
          <div class="sidebar-spots-alert closed-alert">
            <i class="fa-solid fa-lock"></i>
            <span>Набор закрыт</span>
          </div>
        `;
      }
    }

    // CTA Button & Question Link using actions schema
    const isClosed = group.registration === 'closed' || group.status === 'finished';
    
    // Read action config from JSON (fallback to standard values if not defined)
    const regAction = (group.actions && group.actions.registration) || { enabled: !isClosed, label: 'Записаться', url: '' };
    const qnAction = (group.actions && group.actions.question) || { enabled: true, label: 'Задать вопрос', url: 'https://t.me/SantaluciaK' };

    let actionsHtml = '';

    // Show registration button only if registration is open AND registration is enabled in json actions
    const showReg = regAction.enabled && !isClosed;
    const showQn = qnAction.enabled;

    if (showReg || showQn) {
      actionsHtml += `<div class="group-actions-block">`;
      
      if (showReg) {
        let ctaAttr = '';
        const regUrl = regAction.url || '';
        const regLabel = regAction.label || 'Записаться';
        
        if (regUrl && regUrl.trim() !== '') {
          // Real Google Form URL will be used here later
          ctaAttr = `href="${regUrl}" target="_blank" rel="noopener noreferrer"`;
        } else {
          // Visually active dummy button when registration.url is empty
          // This is where later the user will insert the Google Forms link
          ctaAttr = `href="#" onclick="event.preventDefault();"`;
        }
        actionsHtml += `
                  <!-- Кнопка «Записаться»: в будущем здесь будет использоваться actions.registration.url (ссылка на Google Form) -->
                  <a ${ctaAttr} data-group-id="${group.id}" class="btn btn-primary sidebar-cta-btn">${regLabel}</a>
        `;
      }
      
      if (showQn) {
        const qnUrl = qnAction.url && qnAction.url.trim() !== '' 
          ? qnAction.url 
          : 'https://t.me/SantaluciaK';
        const qnLabel = qnAction.label || 'Задать вопрос';
        
        actionsHtml += `
                  <!-- Кнопка «Задать вопрос»: использует actions.question.url (ссылка на Telegram) -->
                  <a href="${qnUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-outline sidebar-question-btn">${qnLabel}</a>
        `;
      }
      
      actionsHtml += `</div>`;
    }

    // Collapsed and Expanded template structure
    cardEl.innerHTML = `
      <!-- Collapsed Header Trigger -->
      <div class="group-card-header-block" role="button" aria-expanded="false" tabindex="0">
        <div class="group-badges-row">
          ${badgesHtml}
        </div>
        <h3 class="group-card-title">${group.title}</h3>
        ${group.subtitle ? `<p class="group-card-subtitle" style="font-size: 1.1rem; font-weight: 500; color: var(--primary); margin-top: -0.5rem; margin-bottom: 1.25rem;">${group.subtitle}</p>` : ''}
        <div class="group-card-short-desc">${group.shortDescription}</div>
        
        <div class="group-stats-summary">
          <div class="group-stat-item">
            <i class="fa-solid fa-calendar-day"></i>
            <div>
              <span class="group-stat-label">Старт</span>
              <span>${group.startDate}</span>
            </div>
          </div>
          <div class="group-stat-item">
            <i class="fa-solid fa-rotate"></i>
            <div>
              <span class="group-stat-label">Встречи</span>
              <span>${group.meetings} сессий</span>
            </div>
          </div>
          <div class="group-stat-item">
            <i class="fa-solid fa-clock"></i>
            <div>
              <span class="group-stat-label">Длительность</span>
              <span>по ${group.meetingDuration}</span>
            </div>
          </div>
          <div class="group-stat-item">
            <i class="fa-solid fa-euro-sign"></i>
            <div>
              <span class="group-stat-label">Стоимость</span>
              <span>${group.price}</span>
            </div>
          </div>
        </div>

        <button class="group-expand-trigger" aria-label="Развернуть подробное описание">
          <i class="fa-solid fa-chevron-down"></i>
        </button>
      </div>

      <!-- Expandable Grid Container -->
      <div class="group-expandable-content">
        <div class="group-expandable-inner">
          <div class="group-detailed-body">
            <div class="group-details-grid">
              
              <!-- Main detail fields -->
              <div class="details-main-content">
                ${group.program ? programHtml : `
                <div class="details-block">
                  <h4 class="details-block-title"><i class="fa-solid fa-circle-info"></i> Описание группы</h4>
                  <p class="details-text">${group.description}</p>
                </div>

                <div class="details-block">
                  <h4 class="details-block-title"><i class="fa-solid fa-clipboard-question"></i> Для кого эта группа</h4>
                  <ul class="details-list">
                    ${audienceListHtml}
                  </ul>
                </div>

                <div class="details-block">
                  <h4 class="details-block-title"><i class="fa-solid fa-compass"></i> Ключевые темы программы</h4>
                  <ul class="details-list">
                    ${topicsListHtml}
                  </ul>
                </div>

                ${workFormatListHtml ? `
                <div class="details-block">
                  <h4 class="details-block-title"><i class="fa-solid fa-gears"></i> Формат работы</h4>
                  <ul class="details-list">
                    ${workFormatListHtml}
                  </ul>
                </div>
                ` : ''}
                `}
                
                ${noticeHtml}
              </div>

              <!-- Sidebar org information -->
              <div class="details-sidebar-box">
                <h4 class="details-block-title" style="border-bottom: 1px solid var(--border-color); padding-bottom: 0.75rem; margin-bottom: 1.25rem;">Организация</h4>
                
                <div class="sidebar-org-list">
                  <div class="sidebar-org-item">
                    <span class="sidebar-org-label">Ведущие</span>
                    <span class="sidebar-org-value">${leadersSummary}</span>
                  </div>
                  <div class="sidebar-org-item">
                    <span class="sidebar-org-label">Даты проведения</span>
                    <span class="sidebar-org-value">${group.startDate} — ${group.endDate}</span>
                  </div>
                  <div class="sidebar-org-item">
                    <span class="sidebar-org-label">Расписание</span>
                    <span class="sidebar-org-value">${group.schedule}</span>
                  </div>
                  <div class="sidebar-org-item">
                    <span class="sidebar-org-label">Формат проведения</span>
                    <span class="sidebar-org-value">${group.format}</span>
                  </div>
                  <div class="sidebar-org-item">
                    <span class="sidebar-org-label">Стоимость участия</span>
                    <span class="sidebar-org-value">${group.price}</span>
                  </div>
                </div>

                ${spotsAlertHtml}

                ${actionsHtml}
              </div>

            </div>

            <!-- Group Leaders detail profiles -->
            <div class="group-leaders-section">
              <h4 class="details-block-title" style="margin-bottom: 0.5rem;"><i class="fa-solid fa-user-tie"></i> Ведущие группы</h4>
              <div class="leaders-grid">
                ${leadersCardsHtml}
              </div>
            </div>

          </div>
        </div>
      </div>
    `;

    return cardEl;
  }

  // Animation Toggle Handlers
  function initExpandToggles() {
    const cards = document.querySelectorAll('.group-card');

    cards.forEach(card => {
      const headerBlock = card.querySelector('.group-card-header-block');
      const contentBlock = card.querySelector('.group-expandable-content');

      const toggleOpen = () => {
        const isOpen = card.classList.contains('open');

        // Close other cards first (optional, but makes layout cleaner)
        if (!isOpen) {
          cards.forEach(otherCard => {
            if (otherCard !== card && otherCard.classList.contains('open')) {
              otherCard.classList.remove('open');
              otherCard.querySelector('.group-expandable-content').classList.remove('open');
              otherCard.querySelector('.group-card-header-block').setAttribute('aria-expanded', 'false');
            }
          });
        }

        // Toggle current card
        card.classList.toggle('open');
        contentBlock.classList.toggle('open');
        headerBlock.setAttribute('aria-expanded', !isOpen);
      };

      headerBlock.addEventListener('click', toggleOpen);

      // Support enter key on focus for accessibility
      headerBlock.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleOpen();
        }
      });
    });
  }

  // Modal Handlers
  function initModalHandlers() {
    const modal = document.getElementById('application-modal');
    const closeBtn = document.getElementById('modal-close');
    const cancelBtn = document.getElementById('app-cancel-btn');
    const okBtn = document.getElementById('modal-success-ok-btn');
    const form = document.getElementById('group-application-form');
    const errorAlert = document.getElementById('form-error-alert');
    
    if (!modal || !form) return;

    // Open Modal when clicking "Записаться"
    // Since cards are created dynamically, we can use event delegation on #groups-list!
    groupsList.addEventListener('click', (e) => {
      const registerBtn = e.target.closest('.sidebar-cta-btn');
      if (registerBtn && !registerBtn.classList.contains('disabled')) {
        e.preventDefault();
        
        // Reset states and fields first
        form.reset();
        clearAllErrors();
        if (errorAlert) {
          errorAlert.classList.add('hidden');
          errorAlert.textContent = '';
        }
        
        // Find group by id from loadedGroups array
        const groupId = registerBtn.getAttribute('data-group-id');
        const groupObj = loadedGroups.find(g => g.id === groupId);
        const title = groupObj ? groupObj.title : 'Неизвестная группа';
        
        // Populate group name field
        document.getElementById('selectedGroup').value = title;
        
        document.getElementById('modal-form-content').classList.remove('hidden');
        document.getElementById('modal-success-content').classList.add('hidden');
        
        // Open modal
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden'; // Prevent scrolling background
      }
    });

    const closeModal = () => {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      // Reset selected group field to avoid caching old values
      document.getElementById('selectedGroup').value = '';
      if (errorAlert) {
        errorAlert.classList.add('hidden');
        errorAlert.textContent = '';
      }
    };

    // Close listeners
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    okBtn.addEventListener('click', closeModal);
    
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) {
        closeModal();
      }
    });

    // Form inputs real-time validation helpers
    const fields = {
      name: {
        input: document.getElementById('app-name'),
        group: document.getElementById('app-name').parentElement,
        validate: (val) => val.trim().length >= 2
      },
      email: {
        input: document.getElementById('app-email'),
        group: document.getElementById('app-email').parentElement,
        validate: (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim())
      },
      agreement: {
        input: document.getElementById('app-agreement'),
        group: document.getElementById('app-agreement').closest('.checkbox-group'),
        validate: (val, input) => input.checked
      }
    };

    const validateField = (name) => {
      const field = fields[name];
      const isValid = field.validate(field.input.value, field.input);
      if (isValid) {
        field.group.classList.remove('has-error');
      } else {
        field.group.classList.add('has-error');
      }
      return isValid;
    };

    const clearAllErrors = () => {
      Object.keys(fields).forEach(key => {
        fields[key].group.classList.remove('has-error');
      });
    };

    // Attach validation listeners
    Object.keys(fields).forEach(key => {
      const field = fields[key];
      const eventType = field.input.type === 'checkbox' ? 'change' : 'input';
      field.input.addEventListener(eventType, () => validateField(key));
    });

    // Form submit handler
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      let isFormValid = true;
      Object.keys(fields).forEach(key => {
        if (!validateField(key)) {
          isFormValid = false;
        }
      });

      if (!isFormValid) {
        const firstError = modal.querySelector('.has-error input');
        if (firstError) firstError.focus();
        return;
      }

      // Submission values
      const submitBtn = document.getElementById('app-submit-btn');
      const btnText = submitBtn.querySelector('.btn-text');
      const btnSpinner = submitBtn.querySelector('.btn-spinner');

      // Clear previous error
      if (errorAlert) {
        errorAlert.classList.add('hidden');
        errorAlert.textContent = '';
      }

      // Disable inputs and show loading state
      submitBtn.disabled = true;
      const originalBtnText = btnText.textContent;
      btnText.textContent = 'Отправка...';
      btnSpinner.classList.remove('hidden');
      
      const inputs = form.querySelectorAll('input, textarea, button');
      inputs.forEach(input => input.disabled = true);

      const formData = {
        group: document.getElementById('selectedGroup').value,
        name: fields.name.input.value,
        email: fields.email.input.value,
        contact: document.getElementById('app-contact').value,
        message: document.getElementById('app-message').value,
        consent: fields.agreement.input.checked,
        website: document.getElementById('app-website').value
      };

      // Output payload to console for validation
      console.log('Sending payload:', formData);

      try {
        const response = await fetch('/api/group-application', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(formData)
        });

        const result = await response.json();

        if (response.ok && result.success) {
          // Success
          document.getElementById('modal-form-content').classList.add('hidden');
          document.getElementById('modal-success-content').classList.remove('hidden');
          form.reset();
        } else {
          // Show user-friendly error message from server
          if (errorAlert) {
            errorAlert.textContent = result.message || 'Не удалось отправить заявку. Попробуйте ещё раз позже.';
            errorAlert.classList.remove('hidden');
          }
        }
      } catch (err) {
        console.error('Submission error:', err);
        if (errorAlert) {
          errorAlert.textContent = 'Не удалось отправить заявку. Попробуйте ещё раз позже.';
          errorAlert.classList.remove('hidden');
        }
      } finally {
        // Re-enable and reset button loading states
        submitBtn.disabled = false;
        btnText.textContent = originalBtnText;
        btnSpinner.classList.add('hidden');
        inputs.forEach(input => input.disabled = false);
      }
    });
  }
});
