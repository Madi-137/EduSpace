window.addEventListener("load", async () => {
    const roomUrl = localStorage.getItem("roomUrl");
    const username = localStorage.getItem("username") || "Гость";

    const mainStage = document.getElementById("mainStage");
    const sidePanel = document.getElementById("sidePanel");

    const showAudienceBtn = document.getElementById("showAudienceBtn");
    const showSpeakerBtn = document.getElementById("showSpeakerBtn");
    const showScreenBtn = document.getElementById("showScreenBtn");
    const shareScreenBtn = document.getElementById("shareScreenBtn");

    const micBtn = document.getElementById("micBtn");
    const camBtn = document.getElementById("camBtn");
    const raiseHandBtn = document.getElementById("raiseHandBtn");
    const leaveBtn = document.getElementById("leaveBtn");
    const endConferenceBtn = document.getElementById("endConferenceBtn");
    const recordBtn = document.getElementById("recordBtn");

    const messages = document.getElementById("messages");
    const chatInput = document.getElementById("chatInput");
    const sendBtn = document.getElementById("sendBtn");

    const app = document.querySelector(".app");
    const rightColumn = document.querySelector(".right-column");
    const toggleSidebarBtn = document.getElementById("toggleSidebarBtn");
    const notificationContainer = document.getElementById(
        "notificationContainer",
    );

    const currentRole = localStorage.getItem("role") || "student";
    const participantPresence = {};
    const demoMode = false;

    let mediaRecorder = null;
    let recordedChunks = [];
    let isRecording = false;

    if (currentRole !== "teacher" && endConferenceBtn) {
        endConferenceBtn.style.display = "none";
    }

    if (currentRole !== "teacher" && recordBtn) {
        recordBtn.style.display = "none";
    }

    if (currentRole === "teacher" && raiseHandBtn) {
        raiseHandBtn.style.display = "none";
    }

    const demoTeacher = {
        session_id: "demo-teacher",
        user_name: "Мади Кайратович",
        demo: true,
        role: "teacher",
        tracks: {
            audio: { state: "playable" },
            video: { state: "off" },
            screenVideo: { state: "off" },
        },
    };

    const demoStudents = [
        {
            session_id: "demo-1",
            user_name: "Ансар",
            demo: true,
            tracks: {
                audio: { state: "off" },
                video: { state: "off" },
                screenVideo: { state: "off" },
            },
        },
        {
            session_id: "demo-2",
            user_name: "Дамир",
            demo: true,
            tracks: {
                audio: { state: "off" },
                video: { state: "off" },
                screenVideo: { state: "off" },
            },
        },
        {
            session_id: "demo-3",
            user_name: "Габриэль",
            demo: true,
            tracks: {
                audio: { state: "off" },
                video: { state: "off" },
                screenVideo: { state: "off" },
            },
        },
        {
            session_id: "demo-4",
            user_name: "Тимур",
            demo: true,
            tracks: {
                audio: { state: "off" },
                video: { state: "off" },
                screenVideo: { state: "off" },
            },
        },
        {
            session_id: "demo-5",
            user_name: "Стеф",
            demo: true,
            tracks: {
                audio: { state: "off" },
                video: { state: "off" },
                screenVideo: { state: "off" },
            },
        },
        {
            session_id: "demo-6",
            user_name: "Асан",
            demo: true,
            tracks: {
                audio: { state: "off" },
                video: { state: "off" },
                screenVideo: { state: "off" },
            },
        },
    ];

    if (!roomUrl) {
        alert("Нет ссылки на комнату");
        window.location.href = "index.html";
        return;
    }

    const roomName = roomUrl.split("/").filter(Boolean).pop();
    const call = Daily.createCallObject();

    let micOn = false;
    let camOn = false;
    let stageMode = "audience";
    let chatVisible = true;
    let activeSpeakerId = null;
    let handRaised = false;

    let selectedParticipantId = null;
    let selectedPreviewMode = "camera";

    let visibleDemoCount = 0;

    function showNotification(text, type = "success", duration = 3000) {
        if (!notificationContainer) return;

        const notification = document.createElement("div");

        notification.className = `notification ${type}`;

        notification.textContent = text;

        notificationContainer.appendChild(notification);

        setTimeout(() => {
            notification.style.opacity = "0";

            notification.style.transform = "translateX(30px)";

            setTimeout(() => {
                notification.remove();
            }, 250);
        }, duration);
    }

    function startDemoParticipantsAnimation() {
        if (!demoMode) return;

        visibleDemoCount = 0;

        const interval = setInterval(() => {
            visibleDemoCount++;

            scheduleRender();

            if (visibleDemoCount >= demoStudents.length) {
                clearInterval(interval);
            }
        }, 350);
    }

    let renderScheduled = false;

    function scheduleRender() {
        if (renderScheduled) return;

        renderScheduled = true;

        requestAnimationFrame(() => {
            renderScheduled = false;
            renderAllUI();
        });
    }

    function updateButtons() {
        if (micBtn) {
            micBtn.style.background = micOn ? "#16a34a" : "#a0b5d6";
        }

        if (camBtn) {
            camBtn.style.background = camOn ? "#2563eb" : "#a0b5d6";
        }

        if (shareScreenBtn) {
            shareScreenBtn.style.background = isLocalScreenSharing()
                ? "#f59e0b"
                : "#a0b5d6";

            shareScreenBtn.innerHTML = "🖥";
        }
    }

    function toggleChatVisibility() {
        chatVisible = !chatVisible;

        if (rightColumn) {
            rightColumn.classList.toggle("hidden-column", !chatVisible);
        }

        if (app) {
            app.classList.toggle("chat-hidden", !chatVisible);
        }

        updateSidebarButton();
        scheduleRender();
    }

    function updateSidebarButton() {
        if (!toggleSidebarBtn) return;
        toggleSidebarBtn.textContent = chatVisible ? ">" : "<";
    }

    function getParticipantName(participant) {
        return participant?.user_name || participant?.userName || "Участник";
    }

    function getVideoTrack(participant) {
        return participant?.tracks?.video?.persistentTrack || null;
    }

    function getScreenTrack(participant) {
        return participant?.tracks?.screenVideo?.persistentTrack || null;
    }

    function getParticipantStatus(participant) {
        const audioState = participant?.tracks?.audio?.state || "off";
        const videoState = participant?.tracks?.video?.state || "off";

        return {
            micOn: audioState === "playable" || audioState === "sendable",

            camOn: videoState === "playable" || videoState === "sendable",
        };
    }

    function getLocalSessionId() {
        return call.participants()?.local?.session_id || null;
    }

    function sendPresence(recipient = "*") {
        const sessionId = getLocalSessionId();
        if (!sessionId) return;

        const payload = {
            type: "presence",
            sessionId,
            username,
            role: currentRole,
        };

        participantPresence[sessionId] = {
            username,
            role: currentRole,
        };

        try {
            call.sendAppMessage(payload, recipient);
        } catch (e) {
            console.error("Ошибка отправки presence:", e);
        }
    }

    function requestPresence() {
        const sessionId = getLocalSessionId();
        if (!sessionId) return;

        try {
            call.sendAppMessage({
                type: "presence-request",
                sessionId,
            });
        } catch (e) {
            console.error("Ошибка запроса presence:", e);
        }
    }

    function isScreenPlayable(participant) {
        return (
            participant?.tracks?.screenVideo?.state === "playable" &&
            !!getScreenTrack(participant)
        );
    }

    function isLocalScreenSharing() {
        const localParticipant = call.participants()?.local;
        return !!localParticipant && isScreenPlayable(localParticipant);
    }

    function attachTrackToVideo(videoEl, track, isLocal) {
        if (!videoEl || !track) return;

        const currentTrack =
            videoEl.srcObject &&
            videoEl.srcObject.getVideoTracks &&
            videoEl.srcObject.getVideoTracks()[0];

        if (currentTrack === track) return;

        videoEl.srcObject = new MediaStream([track]);
        videoEl.muted = !!isLocal;

        if (videoEl.paused) {
            videoEl.play().catch((err) => console.log("video play error", err));
        }
    }

    function getSpeakerCandidate() {
        const participants = Object.values(call.participants());

        const localParticipant = participants.find((p) => p.local);
        if (localParticipant) return localParticipant;

        const remoteParticipant = participants.find((p) => !p.local);
        return remoteParticipant || null;
    }

    function getSpeakerParticipant() {
        const participants = Object.values(call.participants());

        const localWithVideo = participants.find(
            (p) =>
                p.local &&
                p?.tracks?.video?.state === "playable" &&
                getVideoTrack(p),
        );

        if (localWithVideo) return localWithVideo;

        const remoteWithVideo = participants.find(
            (p) =>
                !p.local &&
                p?.tracks?.video?.state === "playable" &&
                getVideoTrack(p),
        );

        return remoteWithVideo || null;
    }

    function getScreenParticipant() {
        const participants = Object.values(call.participants());

        const localWithScreen = participants.find(
            (p) => p.local && isScreenPlayable(p),
        );

        if (localWithScreen) return localWithScreen;

        const remoteWithScreen = participants.find(
            (p) => !p.local && isScreenPlayable(p),
        );

        return remoteWithScreen || null;
    }

    function getParticipantBySessionId(sessionId) {
        if (!sessionId) return null;

        const participants = Object.values(call.participants());
        return participants.find((p) => p.session_id === sessionId) || null;
    }

    function getPreviewParticipant() {
        const selected = getParticipantBySessionId(selectedParticipantId);
        if (selected) return selected;

        return getSpeakerCandidate();
    }

    function handleAudienceParticipantInteract(payload) {
        if (!payload || !payload.sessionId) return;

        if (payload.sessionId.startsWith("demo-")) {
            return;
        }

        selectedParticipantId = payload.sessionId;
        selectedPreviewMode = payload.mode === "screen" ? "screen" : "camera";

        scheduleRender();
    }

    function getAudienceParticipants() {
        const participants = Object.values(call.participants());

        let teacher = null;
        const students = [];

        participants.forEach((participant) => {
            const presence = participantPresence[participant.session_id];

            if (presence?.role === "teacher" && !teacher) {
                teacher = participant;
            } else {
                students.push(participant);
            }
        });

        if (!teacher && demoMode) {
            teacher = demoTeacher;
        }

        const filteredStudents = students.filter(
            (participant) =>
                !teacher || participant.session_id !== teacher.session_id,
        );

        const visibleDemoStudents = demoStudents.slice(0, visibleDemoCount);

        const audienceStudents = demoMode
            ? [...filteredStudents, ...visibleDemoStudents]
            : filteredStudents;

        return {
            teacher,
            students: audienceStudents,
        };
    }

    function createVideoElement(track, isLocal, fit = "cover") {
        const video = document.createElement("video");

        video.autoplay = true;
        video.playsInline = true;
        video.muted = !!isLocal;
        video.style.width = "100%";
        video.style.height = "100%";
        video.style.objectFit = fit;
        video.style.display = "block";

        attachTrackToVideo(video, track, isLocal);

        return video;
    }

    function createLabel(text) {
        const label = document.createElement("div");
        label.className = "stage-label";
        label.textContent = text;
        return label;
    }

    function createPlaceholder(text, className = "stage-placeholder") {
        const box = document.createElement("div");
        box.className = className;
        box.textContent = text;
        return box;
    }

    function getColorFromName(name) {
        const colors = [
            "#4f46e5",
            "#0ea5e9",
            "#10b981",
            "#f59e0b",
            "#ef4444",
            "#8b5cf6",
        ];

        let hash = 0;

        for (let i = 0; i < name.length; i++) {
            hash = name.charCodeAt(i) + ((hash << 5) - hash);
        }

        return colors[Math.abs(hash) % colors.length];
    }

    function createAvatarPlaceholder(name, subtext = "", small = false) {
        const box = document.createElement("div");

        box.className = small ? "side-placeholder" : "stage-placeholder";
        box.style.background = "#1f2937";
        box.style.color = "#ffffff";
        box.style.display = "flex";
        box.style.flexDirection = "column";
        box.style.alignItems = "center";
        box.style.justifyContent = "center";
        box.style.gap = "10px";

        const avatar = document.createElement("div");
        const avatarSize = small ? 54 : 74;

        avatar.style.width = avatarSize + "px";
        avatar.style.height = avatarSize + "px";
        avatar.style.borderRadius = "50%";
        avatar.style.display = "flex";
        avatar.style.alignItems = "center";
        avatar.style.justifyContent = "center";
        avatar.style.fontWeight = "bold";
        avatar.style.fontSize = small ? "22px" : "30px";
        avatar.style.background = getColorFromName(name || "У");
        avatar.style.color = "#fff";
        avatar.textContent = (name || "У").trim().charAt(0).toUpperCase();

        const title = document.createElement("div");

        title.style.fontSize = small ? "14px" : "18px";
        title.style.fontWeight = "600";
        title.style.textAlign = "center";
        title.textContent = name || "Участник";

        box.appendChild(avatar);
        box.appendChild(title);

        if (subtext) {
            const hint = document.createElement("div");

            hint.style.fontSize = small ? "11px" : "13px";
            hint.style.opacity = "0.8";
            hint.style.textAlign = "center";
            hint.textContent = subtext;

            box.appendChild(hint);
        }

        return box;
    }

    function renderAudienceInto(container, small = false) {
        if (!container) return;

        if (
            !window.EduSpaceAudience ||
            typeof window.EduSpaceAudience.renderAudience !== "function"
        ) {
            container.innerHTML = "";
            container.appendChild(
                createPlaceholder(
                    "Аудитория недоступна",
                    small ? "side-placeholder" : "stage-placeholder",
                ),
            );
            return;
        }

        const audienceData = getAudienceParticipants();

        window.EduSpaceAudience.renderAudience(container, {
            small,
            teacher: audienceData.teacher,
            students: audienceData.students,
            activeSpeakerId,
            selectedParticipantId,
            selectedPreviewMode,
            getParticipantName,
            getParticipantStatus,
            onParticipantInteract: handleAudienceParticipantInteract,
        });
    }

    async function toggleRecording() {
        try {
            if (isRecording && mediaRecorder) {
                mediaRecorder.stop();
                return;
            }

            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: true,
            });

            recordedChunks = [];

            mediaRecorder = new MediaRecorder(stream, {
                mimeType: "video/webm",
            });

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    recordedChunks.push(event.data);
                }
            };

            mediaRecorder.onstop = async () => {
                const blob = new Blob(recordedChunks, {
                    type: "video/webm",
                });

                const sessionId = localStorage.getItem("sessionId");
                const token = localStorage.getItem("teacherToken");

                if (sessionId && token) {
                    const formData = new FormData();

                    formData.append(
                        "recording",
                        blob,
                        `recording-${Date.now()}.webm`,
                    );
                    formData.append("sessionId", sessionId);

                    const uploadResponse = await fetch("/api/upload-recording", {
    method: "POST",
    headers: {
        Authorization: `Bearer ${token}`,
    },
    body: formData,
});

const uploadData = await uploadResponse.json();

console.log("Recording upload response:", uploadData);

if (!uploadResponse.ok) {
    alert(uploadData.error || "Ошибка загрузки записи на сервер");
}
                }

                const url = URL.createObjectURL(blob);

                const a = document.createElement("a");
                a.href = url;
                a.download = `eduspace-recording-${Date.now()}.webm`;
                a.click();

                URL.revokeObjectURL(url);

                isRecording = false;

                if (recordBtn) {
                    recordBtn.style.background = "#a0b5d6";
                }

                stream.getTracks().forEach((track) => track.stop());
            };

            mediaRecorder.start();

            isRecording = true;

            if (recordBtn) {
                recordBtn.style.background = "#dc2626";
            }
        } catch (error) {
            console.error("Ошибка записи:", error);
        }
    }

    function renderSpeakerInto(
        container,
        small = false,
        forcedParticipant = null,
    ) {
        if (!container) return;

        container.innerHTML = "";

        const participant = forcedParticipant || getPreviewParticipant();

        if (!participant) {
            container.appendChild(
                createAvatarPlaceholder(
                    "Участник",
                    "Нет активного видео",
                    small,
                ),
            );
            return;
        }

        const track = getVideoTrack(participant);
        const participantName =
            getParticipantName(participant) +
            (participant.local ? " (Вы)" : "");

        if (!track || participant?.tracks?.video?.state !== "playable") {
            container.appendChild(
                createAvatarPlaceholder(
                    participantName,
                    "Камера выключена",
                    small,
                ),
            );
            return;
        }

        const video = createVideoElement(track, participant.local, "cover");
        const label = createLabel(participantName);

        container.appendChild(video);
        container.appendChild(label);

        requestAnimationFrame(() => {
            video
                .play()
                .catch((err) => console.log("speaker preview play error", err));
        });
    }

    function renderParticipantScreenInto(
        container,
        participant,
        small = false,
    ) {
        if (!container) return;

        container.innerHTML = "";

        const participantName =
            getParticipantName(participant) +
            (participant.local ? " (Вы)" : "");

        const track = getScreenTrack(participant);

        if (!track || participant?.tracks?.screenVideo?.state !== "playable") {
            renderSpeakerInto(container, small, participant);
            return;
        }

        const video = createVideoElement(track, participant.local, "contain");
        video.style.background = "#111";

        const label = createLabel("Экран: " + participantName);

        container.appendChild(video);
        container.appendChild(label);

        requestAnimationFrame(() => {
            video
                .play()
                .catch((err) =>
                    console.log("participant screen preview play error", err),
                );
        });
    }

    function renderScreenInto(container) {
        if (!container) return;

        container.innerHTML = "";

        const participant = getScreenParticipant();

        if (!participant) {
            container.appendChild(
                createPlaceholder("Демонстрация экрана не запущена"),
            );
            return;
        }

        const track = getScreenTrack(participant);

        if (!track) {
            container.appendChild(createPlaceholder("Экран недоступен"));
            return;
        }

        const video = createVideoElement(track, participant.local, "contain");
        video.style.background = "#111";

        const label = createLabel("Экран: " + getParticipantName(participant));

        container.appendChild(video);
        container.appendChild(label);

        requestAnimationFrame(() => {
            video
                .play()
                .catch((err) => console.log("screen preview play error", err));
        });
    }

    function renderStage() {
        if (!mainStage) return;

        if (stageMode === "audience") {
            renderAudienceInto(mainStage, false);
            return;
        }

        if (stageMode === "speaker") {
            renderSpeakerInto(mainStage, false);
            return;
        }

        if (stageMode === "screen") {
            renderScreenInto(mainStage);
        }
    }

    function renderSidePanel() {
        if (!sidePanel) return;

        if (stageMode === "speaker") {
            sidePanel.innerHTML = "";
            sidePanel.appendChild(
            createPlaceholder("Аудитория открыта в основном режиме", "side-placeholder")
        );
        return;
        }

        if (stageMode === "audience") {
            const selectedParticipant = getParticipantBySessionId(
                selectedParticipantId,
            );

            if (selectedParticipant && selectedPreviewMode === "screen") {
                renderParticipantScreenInto(
                    sidePanel,
                    selectedParticipant,
                    true,
                );
                return;
            }

            renderSpeakerInto(sidePanel, true);
            return;
        }

        if (stageMode === "screen") {
            renderSpeakerInto(sidePanel, true);
        }
    }

    function renderAllUI() {
        renderStage();
        renderSidePanel();
        updateButtons();
    }

    function addMessage(author, text, isOwn = false) {
        if (!messages) return;

        const msg = document.createElement("div");
        msg.className = "message-item " + (isOwn ? "own" : "other");

        const authorEl = document.createElement("div");
        authorEl.className = "message-author";
        authorEl.textContent = author;

        const textEl = document.createElement("div");
        textEl.textContent = text;

        msg.appendChild(authorEl);
        msg.appendChild(textEl);
        messages.appendChild(msg);

        messages.scrollTop = messages.scrollHeight;
    }

    async function sendChatMessage() {
        if (!chatInput) return;

        const text = chatInput.value.trim();
        if (!text) return;

        try {
            await call.sendAppMessage({
                type: "chat",
                text,
                author: username,
            });

            addMessage(username, text, true);
            chatInput.value = "";
        } catch (e) {
            console.error("Ошибка отправки сообщения:", e);
        }
    }

    async function toggleScreenShare() {
        try {
            if (isLocalScreenSharing()) {
                await call.stopScreenShare();
                scheduleRender();
                return;
            }

            if (currentRole === "teacher") {
                await call.startScreenShare({
                    displayMediaOptions: {
                        video: true,
                        audio: true,
                    },
                });

                stageMode = "screen";
                scheduleRender();
                return;
            }
            call.sendAppMessage(
                {
                    type: "screen-request",
                    fromSessionId: getLocalSessionId(),
                    fromName: username,
                },
                "*",
            );

            addMessage(
                username,
                "запрашивает разрешение на демонстрацию экрана 🖥",
                true,
            );

            call.sendAppMessage(
                {
                    type: "chat",
                    text: "запрашивает разрешение на демонстрацию экрана 🖥",
                    author: username,
                },
                "*",
            );

            showNotification("Запрос отправлен преподавателю", "success");
        } catch (e) {
            console.error("Ошибка screen share:", e);
            alert("Не удалось выполнить действие с демонстрацией экрана");
        }
    }

    function toggleRaiseHand() {
        handRaised = !handRaised;

        if (handRaised) {
            addMessage(username, "поднял(а) руку ✋", true);

            call.sendAppMessage(
                {
                    type: "chat",
                    text: "поднял(а) руку ✋",
                    author: username,
                },
                "*",
            );
        }

        const sessionId = getLocalSessionId();

        if (!sessionId) return;

        call.sendAppMessage(
            {
                type: "raise-hand",
                sessionId,
                raised: handRaised,
            },
            "*",
        );

        const localParticipant = call.participants()?.local;

        if (localParticipant) {
            localParticipant.handRaised = handRaised;
        }

        if (raiseHandBtn) {
            raiseHandBtn.style.background = handRaised ? "#f59e0b" : "#374151";
        }

        scheduleRender();
    }

    async function endConference() {
        const isTeacher = currentRole === "teacher";

        if (!isTeacher) {
            alert("Завершить конференцию может только преподаватель");
            return;
        }

        const confirmed = confirm("Завершить конференцию для всех участников?");
        if (!confirmed) return;

        try {
            call.sendAppMessage(
                {
                    type: "end-call",
                },
                "*",
            );

            await call.leave();

            await fetch("/api/delete-room", {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${localStorage.getItem("teacherToken")}`,
                },
                body: JSON.stringify({
                    roomName,
                }),
            });

            localStorage.removeItem("roomUrl");
            window.location.href = "create.html";
        } catch (error) {
            console.error("Ошибка завершения конференции:", error);
            alert("Не удалось завершить конференцию");
        }
    }

    updateButtons();
    updateSidebarButton();

    toggleSidebarBtn?.addEventListener("click", toggleChatVisibility);

    try {
        await call.join({
            url: roomUrl,
            userName: username,
            startAudioOff: true,
            startVideoOff: true,
        });

        micOn = false;
        camOn = false;

        sendPresence();
        requestPresence();
        renderAllUI();
        startDemoParticipantsAnimation();
    } catch (e) {
        console.error("Ошибка подключения:", e);
        alert("Не удалось подключиться к комнате");
        return;
    }

    micBtn?.addEventListener("click", async () => {
        try {
            const nextMicState = !micOn;

            micOn = nextMicState;
            updateButtons();

            await call.setLocalAudio(nextMicState);

            if (!micOn && activeSpeakerId === getLocalSessionId()) {
                activeSpeakerId = null;
            }

            scheduleRender();
        } catch (e) {
            micOn = !micOn;
            updateButtons();

            console.error("Ошибка переключения микрофона:", e);
        }
    });

    camBtn?.addEventListener("click", async () => {
        try {
            camOn = !camOn;
            await call.setLocalVideo(camOn);
            scheduleRender();
        } catch (e) {
            console.error(e);
        }
    });

    raiseHandBtn?.addEventListener("click", toggleRaiseHand);

    leaveBtn?.addEventListener("click", async () => {
        try {
            await call.leave();
        } catch (e) {
            console.error(e);
        }

        window.location.href = "index.html";
    });

    showAudienceBtn?.addEventListener("click", () => {
        stageMode = "audience";
        scheduleRender();
    });

    showSpeakerBtn?.addEventListener("click", () => {
        stageMode = "speaker";
        scheduleRender();
    });

    showScreenBtn?.addEventListener("click", () => {
        stageMode = "screen";
        scheduleRender();
    });

    shareScreenBtn?.addEventListener("click", toggleScreenShare);

    sendBtn?.addEventListener("click", sendChatMessage);

    chatInput?.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            sendChatMessage();
        }
    });
    recordBtn?.addEventListener("click", toggleRecording);

    endConferenceBtn?.addEventListener("click", endConference);

    call.on("app-message", async (event) => {
        const data = event?.data;
        const senderSessionId = event?.participant?.session_id;

        if (!data) return;

        if (data.type === "chat") {
            if (data.author === username) return;
            addMessage(data.author || "Участник", data.text || "", false);
            return;
        }

        if (data.type === "presence") {
            if (!data.sessionId) return;

            participantPresence[data.sessionId] = {
                username: data.username || "Участник",
                role: data.role || "student",
            };

            scheduleRender();
            return;
        }

        if (data.type === "presence-request") {
            if (senderSessionId) {
                sendPresence(senderSessionId);
            } else {
                sendPresence();
            }
        }

        if (data.type === "screen-request" && currentRole === "teacher") {
            const allow = confirm(
                `${data.fromName} запрашивает демонстрацию экрана. Разрешить?`,
            );

            call.sendAppMessage(
                {
                    type: "screen-permission",
                    allowed: allow,
                    toSessionId: data.fromSessionId,
                },
                data.fromSessionId,
            );

            return;
        }

        if (
            data.type === "screen-permission" &&
            data.toSessionId === getLocalSessionId()
        ) {
            if (!data.allowed) {
                showNotification(
                    "Преподаватель отклонил демонстрацию",
                    "warning",
                );
                return;
            }

            try {
                await call.startScreenShare({
                    displayMediaOptions: {
                        video: true,
                        audio: true,
                    },
                });

                stageMode = "screen";
                scheduleRender();
            } catch (e) {
                console.error("Ошибка запуска демонстрации:", e);
            }

            return;
        }
        if (data.type === "raise-hand") {
            const participant = getParticipantBySessionId(data.sessionId);

            if (participant) {
                participant.handRaised = data.raised;
            }

            scheduleRender();
            return;
        }

        if (data.type === "end-call") {
            showNotification("Конференция завершена преподавателем", "warning");

            try {
                await call.leave();
            } catch (e) {
                console.error(e);
            }

            localStorage.removeItem("roomUrl");
            window.location.href = "index.html";
            return;
        }
    });

    call.on("participant-joined", () => {
        sendPresence();
        scheduleRender();
    });

    call.on("participant-updated", () => {
        scheduleRender();
    });

    call.on("active-speaker-change", (event) => {
        const newSpeakerId =
            event?.activeSpeaker?.peerId ||
            event?.activeSpeaker?.session_id ||
            null;

        if (newSpeakerId === activeSpeakerId) return;

        activeSpeakerId = newSpeakerId;

        if (stageMode === "audience") {
            scheduleRender();
        }
    });

    call.on("participant-left", (event) => {
        const sessionId = event?.participant?.session_id;

        if (sessionId && participantPresence[sessionId]) {
            delete participantPresence[sessionId];
        }

        if (sessionId && sessionId === activeSpeakerId) {
            activeSpeakerId = null;
        }

        scheduleRender();
    });

    call.on("error", (ev) => {
        console.error("Daily error:", ev);
    });

    call.on("screen-share-error", (ev) => {
        console.error("Screen share error:", ev);
        alert("Ошибка демонстрации экрана");
        scheduleRender();
    });

    window.addEventListener("resize", () => {
        scheduleRender();
    });
});
