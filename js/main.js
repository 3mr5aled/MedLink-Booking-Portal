document.addEventListener('DOMContentLoaded', () => {
    // Doctors Database
    const doctors = [
        {
            id: 'doc-1',
            name: 'Dr. Sarah Jenkins',
            specialty: 'Cardiology',
            rating: 4.9,
            reviewsCount: 142,
            fee: 150.00,
            initials: 'SJ',
            availability: 'Today',
            slots: ['09:00 AM', '10:30 AM', '01:30 PM', '03:00 PM', '04:30 PM']
        },
        {
            id: 'doc-2',
            name: 'Dr. Marcus Vance',
            specialty: 'Pediatrics',
            rating: 4.8,
            reviewsCount: 98,
            fee: 95.00,
            initials: 'MV',
            availability: 'Tomorrow',
            slots: ['08:30 AM', '10:00 AM', '11:30 AM', '02:00 PM', '04:00 PM']
        },
        {
            id: 'doc-3',
            name: 'Dr. Elena Rostova',
            specialty: 'Neurology',
            rating: 4.95,
            reviewsCount: 210,
            fee: 180.00,
            initials: 'ER',
            availability: 'Monday',
            slots: ['09:30 AM', '11:00 AM', '01:00 PM', '03:30 PM']
        },
        {
            id: 'doc-4',
            name: 'Dr. Kenji Tanaka',
            specialty: 'Dermatology',
            rating: 4.7,
            reviewsCount: 84,
            fee: 110.00,
            initials: 'KT',
            availability: 'Today',
            slots: ['10:00 AM', '11:00 AM', '02:30 PM', '05:00 PM']
        }
    ];

    // State
    let selectedDoctor = null;
    let selectedDate = null;
    let selectedSlot = null;
    let activeFilterSpecialty = 'all';
    let callTimerInterval = null;
    let callDurationSeconds = 0;
    let aiRecommendedSpecialty = null;

    // DOM Elements
    const searchInput = document.getElementById('search-doctors');
    const specialtyFilters = document.getElementById('specialty-filters');
    const doctorListContainer = document.getElementById('doctor-list-container');
    
    // View containers
    const viewWelcome = document.getElementById('view-welcome');
    const viewBooking = document.getElementById('view-booking');
    const viewTelehealth = document.getElementById('view-telehealth');
    const viewConfirmation = document.getElementById('view-confirmation');

    // Booking View elements
    const cancelBookingBtn = document.getElementById('btn-cancel-booking');
    const bookingDoctorProfile = document.getElementById('booking-doctor-profile');
    const calendarDateRow = document.getElementById('calendar-date-row');
    const slotsGridContainer = document.getElementById('slots-grid-container');
    const appointmentForm = document.getElementById('appointment-form');
    const consultReason = document.getElementById('consult-reason');

    // Telehealth View elements
    const telehealthDoctorName = document.getElementById('telehealth-doctor-name');
    const consultTimer = document.getElementById('consult-timer');
    const btnHangup = document.getElementById('btn-hangup');
    const doctorAvatarCircle = document.getElementById('doctor-avatar-circle');
    const screenShareBox = document.getElementById('screen-share-box');
    const patientMicIndicator = document.getElementById('patient-mic-indicator');
    const patientVideoFeed = document.getElementById('patient-video-feed');
    
    // Media controls
    const ctrlMute = document.getElementById('ctrl-mute');
    const ctrlCamera = document.getElementById('ctrl-camera');
    const ctrlShare = document.getElementById('ctrl-share');
    const ctrlRecord = document.getElementById('ctrl-record');

    // Chat elements
    const chatMessagesContainer = document.getElementById('chat-messages-container');
    const chatInputForm = document.getElementById('chat-input-form');
    const chatMsgText = document.getElementById('chat-msg-text');

    // Confirmation elements
    const confirmReceiptDetails = document.getElementById('confirm-receipt-details');
    const btnStartConsultationNow = document.getElementById('btn-start-consultation-now');
    const btnBookingDone = document.getElementById('btn-booking-done');

    // Initialize doctor cards list
    const renderDoctorList = () => {
        const query = searchInput.value.toLowerCase().trim();
        doctorListContainer.innerHTML = '';

        const filtered = doctors.filter(doc => {
            const matchesSearch = doc.name.toLowerCase().includes(query) || 
                                  doc.specialty.toLowerCase().includes(query);
            const matchesSpecialty = activeFilterSpecialty === 'all' || doc.specialty === activeFilterSpecialty;
            return matchesSearch && matchesSpecialty;
        });

        if (filtered.length === 0) {
            doctorListContainer.innerHTML = `
                <div style="text-align: center; color: hsl(var(--text-muted)); padding: 2rem 0;">
                    <i data-lucide="folder-search" style="width:32px; height:32px; opacity:0.5; margin-bottom:0.5rem;"></i>
                    <p style="font-size:0.85rem;">No specialists match your criteria</p>
                </div>
            `;
            if (window.lucide) window.lucide.createIcons();
            return;
        }

        filtered.forEach(doc => {
            const isRecommended = aiRecommendedSpecialty && doc.specialty === aiRecommendedSpecialty;
            const card = document.createElement('div');
            card.className = `doctor-card ${selectedDoctor && selectedDoctor.id === doc.id ? 'active' : ''} ${isRecommended ? 'recommended-highlight' : ''}`;
            card.innerHTML = `
                <div class="doc-avatar">${doc.initials}</div>
                <div class="doc-details">
                    <div class="doc-name" style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.25rem; width: 100%;">
                        <span>${doc.name}</span>
                        ${isRecommended ? '<span class="ai-rec-badge"><i data-lucide="sparkles"></i> AI Match</span>' : ''}
                    </div>
                    <div class="doc-specialty">${doc.specialty}</div>
                    <div class="doc-ratings">
                        <span class="rating-star">
                            <i data-lucide="star"></i>
                            ${doc.rating}
                        </span>
                        <span>(${doc.reviewsCount} reviews)</span>
                        <span>•</span>
                        <span>$${doc.fee}</span>
                    </div>
                    <div class="doc-availability">
                        <i data-lucide="calendar" style="width:12px; height:12px;"></i>
                        Available ${doc.availability}
                    </div>
                </div>
            `;

            card.addEventListener('click', () => {
                selectDoctorForBooking(doc);
                // Update active highlight card
                document.querySelectorAll('.doctor-card').forEach(c => c.classList.remove('active'));
                card.classList.add('active');
            });

            doctorListContainer.appendChild(card);
        });

        if (window.lucide) {
            window.lucide.createIcons();
        }
    };

    // Filter by Specialty Chip Clicks
    specialtyFilters.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (!chip) return;

        document.querySelectorAll('#specialty-filters .chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');

        activeFilterSpecialty = chip.dataset.specialty;
        renderDoctorList();
    });

    // Search input typing
    searchInput.addEventListener('input', renderDoctorList);

    // Launch scheduling wizard for a selected Doctor
    const selectDoctorForBooking = (doc) => {
        selectedDoctor = doc;
        selectedDate = null;
        selectedSlot = null;

        // Switch workspace view
        showPanel(viewBooking);

        // Load profile
        bookingDoctorProfile.innerHTML = `
            <div class="profile-avatar">${doc.initials}</div>
            <div class="profile-info">
                <h3>${doc.name}</h3>
                <p>${doc.specialty} Specialist • Fee: $${doc.fee.toFixed(2)}</p>
            </div>
        `;

        // Render Calendar Dates (next 6 days)
        generateCalendarDates();

        // Render Slots
        renderSlotsGrid(doc);
    };

    // Generate Calendar Dates (e.g. Mon 24, Tue 25...)
    const generateCalendarDates = () => {
        calendarDateRow.innerHTML = '';
        const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
        
        for (let i = 0; i < 6; i++) {
            const current = new Date();
            current.setDate(current.getDate() + i);

            const dateCard = document.createElement('div');
            dateCard.className = 'date-card';
            if (i === 0) {
                dateCard.classList.add('active');
                selectedDate = current.toDateString();
            }

            dateCard.innerHTML = `
                <span class="date-day">${dayNames[current.getDay()]}</span>
                <span class="date-num">${current.getDate()}</span>
            `;

            dateCard.addEventListener('click', () => {
                document.querySelectorAll('.date-card').forEach(d => d.classList.remove('active'));
                dateCard.classList.add('active');
                selectedDate = current.toDateString();
                // Randomize slots slightly to simulate live changes
                renderSlotsGrid(selectedDoctor);
            });

            calendarDateRow.appendChild(dateCard);
        }
    };

    // Render time slots grid
    const renderSlotsGrid = (doc) => {
        slotsGridContainer.innerHTML = '';
        selectedSlot = null;

        doc.slots.forEach((slot, index) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'slot-btn';
            btn.textContent = slot;

            // Simulate booking: make some slots randomly taken for demo look
            const isBlocked = (index === 1 && new Date().getDate() % 2 === 0) || (index === 3 && new Date().getHours() > 12);
            if (isBlocked) {
                btn.classList.add('disabled');
                btn.disabled = true;
            } else {
                btn.addEventListener('click', () => {
                    document.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    selectedSlot = slot;
                });
            }

            slotsGridContainer.appendChild(btn);
        });
    };

    // Appointment form submission
    appointmentForm.addEventListener('submit', (e) => {
        e.preventDefault();

        if (!selectedDoctor || !selectedDate || !selectedSlot) {
            alert('Please select both a date and an available slot before confirming.');
            return;
        }

        const reasonText = consultReason.value.trim();
        const appointmentId = 'MED-' + Math.floor(100000 + Math.random() * 900000);

        const appointmentReceipt = {
            id: appointmentId,
            doctorName: selectedDoctor.name,
            specialty: selectedDoctor.specialty,
            fee: selectedDoctor.fee,
            date: selectedDate,
            slot: selectedSlot,
            reason: reasonText,
            timestamp: new Date().toISOString()
        };

        // Save appointment to LocalStorage
        const existing = JSON.parse(localStorage.getItem('medlink_bookings')) || [];
        existing.push(appointmentReceipt);
        localStorage.setItem('medlink_bookings', JSON.stringify(existing));

        // Pop receipt
        confirmReceiptDetails.innerHTML = `
            <div class="receipt-row">
                <span class="receipt-label">Appointment ID</span>
                <span class="receipt-val" style="font-family:var(--font-mono); color:hsl(var(--primary));">${appointmentId}</span>
            </div>
            <div class="receipt-row">
                <span class="receipt-label">Specialist</span>
                <span class="receipt-val">${selectedDoctor.name}</span>
            </div>
            <div class="receipt-row">
                <span class="receipt-label">Specialty</span>
                <span class="receipt-val">${selectedDoctor.specialty}</span>
            </div>
            <div class="receipt-row">
                <span class="receipt-label">Schedule Date</span>
                <span class="receipt-val">${selectedDate}</span>
            </div>
            <div class="receipt-row">
                <span class="receipt-label">Consult Time</span>
                <span class="receipt-val">${selectedSlot}</span>
            </div>
            <div class="receipt-row">
                <span class="receipt-label">Consultation Fee</span>
                <span class="receipt-val">$${selectedDoctor.fee.toFixed(2)}</span>
            </div>
        `;

        // Switch to Confirmation view
        showPanel(viewConfirmation);
        appointmentForm.reset();
    });

    // Launch consultation room from confirmation
    btnStartConsultationNow.addEventListener('click', () => {
        launchTelehealthConsole();
    });

    // Back clicks
    cancelBookingBtn.addEventListener('click', () => {
        showPanel(viewWelcome);
        selectedDoctor = null;
        renderDoctorList();
    });

    btnBookingDone.addEventListener('click', () => {
        showPanel(viewWelcome);
        selectedDoctor = null;
        renderDoctorList();
    });

    // Helper to switch view container panels
    const showPanel = (targetPanel) => {
        viewWelcome.classList.add('d-none');
        viewBooking.classList.add('d-none');
        viewTelehealth.classList.add('d-none');
        viewConfirmation.classList.add('d-none');

        targetPanel.classList.remove('d-none');
    };

    // Telehealth Console Simulator Implementation
    const launchTelehealthConsole = () => {
        showPanel(viewTelehealth);
        
        telehealthDoctorName.textContent = selectedDoctor.name;
        doctorAvatarCircle.firstElementChild.textContent = selectedDoctor.initials;

        // Reset elements
        screenShareBox.classList.add('d-none');
        ctrlShare.classList.remove('active');
        ctrlMute.classList.remove('muted');
        ctrlCamera.classList.remove('active');

        // Start call duration counter
        callDurationSeconds = 0;
        consultTimer.textContent = '00:00';
        clearInterval(callTimerInterval);

        callTimerInterval = setInterval(() => {
            callDurationSeconds++;
            const minutes = Math.floor(callDurationSeconds / 60).toString().padStart(2, '0');
            const seconds = (callDurationSeconds % 60).toString().padStart(2, '0');
            consultTimer.textContent = `${minutes}:${seconds}`;
        }, 1000);

        // Reset chat feed logs
        chatMessagesContainer.innerHTML = `
            <div class="msg system">
                <p>Safe HIPAA-compliant encrypted link created with ${selectedDoctor.name}.</p>
            </div>
        `;

        // Automated Welcome Msg from Doctor after 1 second
        setTimeout(() => {
            appendChatMessage(selectedDoctor.name, `Hello, thank you for connecting. I am reading your symptoms. How can I help you today?`, 'doctor');
        }, 1200);
    };

    // Append messages to Chat log
    const appendChatMessage = (sender, text, type) => {
        const msg = document.createElement('div');
        msg.className = `msg ${type}`;
        msg.innerHTML = `
            <div class="msg-meta">${sender}</div>
            <p>${escapeHTML(text)}</p>
        `;
        chatMessagesContainer.appendChild(msg);
        chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;

        if (window.lucide) window.lucide.createIcons();
    };

    // Chat submit listener
    chatInputForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = chatMsgText.value.trim();
        if (!text) return;

        appendChatMessage('Patient (You)', text, 'patient');
        chatMsgText.value = '';

        // Doctor automated simulation replies
        simulateDoctorResponse(text);
    });

    // Mock response loops
    const doctorResponses = [
        "I understand. Let me check your medical log coordinates.",
        "That helps clarify. Let me share my screen to show you our checkup summary graph.",
        "Could you describe when these symptoms are most prominent?",
        "Excellent. I have updated your therapy file. I will write the prescription details on the chat shortly."
    ];
    let responseIndex = 0;

    const simulateDoctorResponse = (patientMsg) => {
        // Simple keywords trigger
        setTimeout(() => {
            let responseText = doctorResponses[responseIndex];
            responseIndex = (responseIndex + 1) % doctorResponses.length;

            if (patientMsg.toLowerCase().includes('hello') || patientMsg.toLowerCase().includes('hi')) {
                responseText = `Hello! Please tell me more about how you are feeling so I can evaluate properly.`;
            } else if (patientMsg.toLowerCase().includes('share') || patientMsg.toLowerCase().includes('ecg') || patientMsg.toLowerCase().includes('report')) {
                responseText = `Absolutely. Let me share my screen to show you the medical chart files.`;
                // Automatically toggle screen share after a short delay
                setTimeout(() => {
                    if (screenShareBox.classList.contains('d-none')) {
                        ctrlShare.click();
                    }
                }, 800);
            }

            appendChatMessage(selectedDoctor.name, responseText, 'doctor');
        }, 1500);
    };

    // Video media actions simulation
    ctrlMute.addEventListener('click', () => {
        const isMuted = ctrlMute.classList.toggle('muted');
        patientMicIndicator.firstElementChild.setAttribute('data-lucide', isMuted ? 'mic-off' : 'mic');
        if (isMuted) {
            patientMicIndicator.style.backgroundColor = 'hsl(var(--red))';
        } else {
            patientMicIndicator.style.backgroundColor = 'hsla(var(--primary), 0.8)';
        }
        if (window.lucide) window.lucide.createIcons();
    });

    ctrlCamera.addEventListener('click', () => {
        const isCamOff = ctrlCamera.classList.toggle('active'); // active here represents camera off indicator style
        if (isCamOff) {
            patientVideoFeed.style.backgroundColor = '#020304';
            patientVideoFeed.firstElementChild.textContent = 'CAMERA OFF';
        } else {
            patientVideoFeed.style.backgroundColor = '#0b0d10';
            patientVideoFeed.firstElementChild.textContent = 'You';
        }
    });

    ctrlShare.addEventListener('click', () => {
        const isActive = ctrlShare.classList.toggle('active');
        if (isActive) {
            screenShareBox.classList.remove('d-none');
            appendChatMessage('System', `${selectedDoctor.name} has shared a diagnostic viewer screen.`, 'system');
        } else {
            screenShareBox.classList.add('d-none');
        }
    });

    ctrlRecord.addEventListener('click', () => {
        const isRec = ctrlRecord.classList.toggle('active');
        if (isRec) {
            appendChatMessage('System', 'Clinical recording session started. Secure log output initiated.', 'system');
            ctrlRecord.style.color = 'hsl(var(--red))';
        } else {
            appendChatMessage('System', 'Recording file compiled and saved to client cloud archive.', 'system');
            ctrlRecord.style.color = '';
        }
    });

    // Hang up
    btnHangup.addEventListener('click', () => {
        clearInterval(callTimerInterval);
        showPanel(viewWelcome);
        selectedDoctor = null;
        renderDoctorList();
    });

    // Helper to escape HTML characters
    const escapeHTML = (str) => {
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );
    };

    // Symptom Triage Logic
    const triageSymptoms = (text) => {
        const query = text.toLowerCase().trim();
        if (!query) return null;

        // Specialty Categories with Keyword lists
        const specialties = [
            {
                name: 'Cardiology',
                keywords: ['chest', 'heart', 'flutter', 'palpitation', 'cardiac', 'pulse', 'pressure', 'breathing', 'shortness of breath', 'valve'],
                confidence: 96,
                explanation: 'Our clinical NLP parser identified symptoms strongly associated with cardiovascular function. We recommend scheduling an evaluation with a Cardiologist and have filtered matching specialists in the directory.'
            },
            {
                name: 'Pediatrics',
                keywords: ['child', 'baby', 'toddler', 'infant', 'fever', 'pediatric', 'vaccination', 'growth', 'teething', 'colic', 'chickenpox', 'kids'],
                confidence: 94,
                explanation: 'Symptom matching suggests pediatric care is appropriate for this age group or condition. We have flagged our specialized Pediatrics team for child healthcare consultations.'
            },
            {
                name: 'Neurology',
                keywords: ['headache', 'migraine', 'dizziness', 'vertigo', 'numbness', 'seizure', 'brain', 'forgetful', 'nerve', 'neurological', 'tremor', 'fog'],
                confidence: 92,
                explanation: 'Cognitive and sensory indicators suggest neurology alignment. We have highlighted our Neurology specialists to assist with chronic headaches, tremors, or nerve symptoms.'
            },
            {
                name: 'Dermatology',
                keywords: ['rash', 'acne', 'skin', 'mole', 'hives', 'itch', 'itching', 'eczema', 'dermatitis', 'spot', 'burn', 'dry skin', 'allergy'],
                confidence: 95,
                explanation: 'Dermatological symptoms detected. Our AI suggests a visual consultation with a Dermatologist. We have highlighted specialists who treat skin, hair, and nail conditions.'
            }
        ];

        // Scoring
        let bestMatch = null;
        let highestScore = 0;

        specialties.forEach(spec => {
            let score = 0;
            spec.keywords.forEach(keyword => {
                if (query.includes(keyword)) {
                    score += 1;
                }
            });
            if (score > highestScore) {
                highestScore = score;
                bestMatch = spec;
            }
        });

        if (highestScore > 0) {
            return {
                specialty: bestMatch.name,
                confidence: bestMatch.confidence + Math.min(highestScore - 1, 3), // slight boost for multiple matches
                explanation: bestMatch.explanation
            };
        }

        return {
            specialty: 'Unknown',
            confidence: 50,
            explanation: 'Symptom description was too broad or didn\'t match specific clinical patterns. You can view all specialists, try refining your query (e.g. "severe headache" or "chest flutter"), or contact triage support.'
        };
    };

    // DOM Elements for AI Triage
    const aiSymptomInput = document.getElementById('ai-symptom-input');
    const btnAiTriage = document.getElementById('btn-ai-triage');
    const aiTriageResult = document.getElementById('ai-triage-result');
    const triageRecommendedSpecialty = document.getElementById('triage-recommended-specialty');
    const triageConfidenceBar = document.getElementById('triage-confidence-bar');
    const triageConfidenceText = document.getElementById('triage-confidence-text');
    const triageExplanation = document.getElementById('triage-explanation');
    const btnClearTriage = document.getElementById('btn-clear-triage');
    const suggestionsContainer = document.querySelector('.ai-suggestions');

    // Run Triage function
    const runTriage = (text) => {
        if (!text.trim()) return;

        const result = triageSymptoms(text);
        if (!result) return;

        aiRecommendedSpecialty = result.specialty !== 'Unknown' ? result.specialty : null;

        // Show result box
        aiTriageResult.classList.remove('d-none');

        if (result.specialty !== 'Unknown') {
            triageRecommendedSpecialty.textContent = result.specialty;
            triageConfidenceText.textContent = `${result.confidence}%`;
            triageConfidenceBar.style.setProperty('--conf-width', (result.confidence / 100).toString());
            triageConfidenceBar.style.width = `${result.confidence}%`;
            triageExplanation.textContent = result.explanation;

            // Automatically filter the directory list to show matching specialty, or highlight them!
            // Let's filter to this specialty chip
            const chip = document.querySelector(`#specialty-filters .chip[data-specialty="${result.specialty}"]`);
            if (chip) {
                document.querySelectorAll('#specialty-filters .chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                activeFilterSpecialty = result.specialty;
            }
        } else {
            triageRecommendedSpecialty.textContent = 'General Practitioner / Consultation Support';
            triageConfidenceText.textContent = '50%';
            triageConfidenceBar.style.setProperty('--conf-width', '0.5');
            triageConfidenceBar.style.width = '50%';
            triageExplanation.textContent = result.explanation;
        }

        // Re-render doctor list (which highlights the matching specialty doctors)
        renderDoctorList();
    };

    if (btnAiTriage) {
        btnAiTriage.addEventListener('click', () => {
            runTriage(aiSymptomInput.value);
        });
    }

    if (aiSymptomInput) {
        aiSymptomInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                runTriage(aiSymptomInput.value);
            }
        });
    }

    if (btnClearTriage) {
        btnClearTriage.addEventListener('click', () => {
            aiSymptomInput.value = '';
            aiTriageResult.classList.add('d-none');
            aiRecommendedSpecialty = null;
            
            // Reset specialty chips filters to "all"
            const allChip = document.querySelector(`#specialty-filters .chip[data-specialty="all"]`);
            if (allChip) {
                document.querySelectorAll('#specialty-filters .chip').forEach(c => c.classList.remove('active'));
                allChip.classList.add('active');
                activeFilterSpecialty = 'all';
            }
            
            renderDoctorList();
        });
    }

    if (suggestionsContainer) {
        suggestionsContainer.addEventListener('click', (e) => {
            const chip = e.target.closest('.sugg-chip');
            if (!chip) return;

            const symptomText = chip.dataset.symptom;
            aiSymptomInput.value = symptomText;
            runTriage(symptomText);
        });
    }

    // Initial load
    renderDoctorList();
});
