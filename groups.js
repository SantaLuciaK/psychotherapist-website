document.addEventListener('DOMContentLoaded', () => {
  const groupsList = document.getElementById('groups-list');
  const loadingElement = document.getElementById('groups-loading');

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

      // Render cards
      groups.forEach(group => {
        const card = createGroupCard(group);
        groupsList.appendChild(card);
      });

      // Attach Expand/Collapse triggers
      initExpandToggles();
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
    const audienceListHtml = group.targetAudience.map(item => `<li>${item}</li>`).join('');

    // Main Topics items
    const topicsListHtml = group.topics.map(item => `<li>${item}</li>`).join('');

    // Work Format items
    const workFormatListHtml = group.workFormat ? group.workFormat.map(item => `<li>${item}</li>`).join('') : '';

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

    // CTA Button
    const isClosed = group.registration === 'closed' || group.status === 'finished';
    const ctaText = isClosed ? 'Набор закрыт' : 'Записаться в группу';
    const ctaClass = isClosed ? 'btn btn-secondary sidebar-cta-btn disabled' : 'btn btn-primary sidebar-cta-btn';
    const ctaAttr = isClosed ? 'disabled onclick="return false;"' : `href="${group.registrationUrl}" target="_blank" rel="noopener noreferrer"`;

    // Collapsed and Expanded template structure
    cardEl.innerHTML = `
      <!-- Collapsed Header Trigger -->
      <div class="group-card-header-block" role="button" aria-expanded="false" tabindex="0">
        <div class="group-badges-row">
          ${badgesHtml}
        </div>
        <h3 class="group-card-title">${group.title}</h3>
        <p class="group-card-short-desc">${group.shortDescription}</p>
        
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

                <a ${ctaAttr} class="${ctaClass}">${ctaText}</a>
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
});
