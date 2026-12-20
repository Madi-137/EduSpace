const floorImage = new Image();
floorImage.src = "assets/floor_texture.png";

const studentDeskImage = new Image();
studentDeskImage.src = "assets/student_desk.png";

const teacherDeskImage = new Image();
teacherDeskImage.src = "assets/teacher_desk.png";

const studentAvatarImage = new Image();
studentAvatarImage.src = "assets/student.png";

const teacherAvatarImage = new Image();
teacherAvatarImage.src = "assets/teacher.png";

const tumbaImage = new Image();
tumbaImage.src = "assets/tumba.png";

const trashImage = new Image();
trashImage.src = "assets/trash.png";

(function () {
  function getColorFromName(name) {
    const colors = [
      "#4f46e5",
      "#0ea5e9",
      "#10b981",
      "#f59e0b",
      "#ef4444",
      "#8b5cf6",
      "#14b8a6",
      "#ec4899"
    ];

    let hash = 0;

    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }

    return colors[Math.abs(hash) % colors.length];
  }

  function drawRoundedRect(
    ctx,
    x,
    y,
    w,
    h,
    r,
    fillStyle,
    strokeStyle = null,
    lineWidth = 0
  ) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();

    ctx.fillStyle = fillStyle;
    ctx.fill();

    if (strokeStyle && lineWidth > 0) {
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = strokeStyle;
      ctx.stroke();
    }
  }

  function drawWoodFloor(ctx, width, height) {
    if (floorImage.complete && floorImage.naturalWidth > 0) {
      const crop = 14;
      const scale = 0.25;

      const sw = floorImage.naturalWidth - crop * 2;
      const sh = floorImage.naturalHeight - crop * 2;

      const tileW = sw * scale;
      const tileH = sh * scale;

      for (let row = 0, y = 0; y < height; row++, y += tileH) {
        for (let col = 0, x = 0; x < width; col++, x += tileW) {
          ctx.save();

          const flipX = col % 2 === 1;
          const flipY = row % 2 === 1;

          ctx.translate(
            x + (flipX ? tileW : 0),
            y + (flipY ? tileH : 0)
          );

          ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);

          ctx.drawImage(
            floorImage,
            crop,
            crop,
            sw,
            sh,
            0,
            0,
            tileW,
            tileH
          );

          ctx.restore();
        }
      }

      return;
    }

    ctx.fillStyle = "#8b5e3c";
    ctx.fillRect(0, 0, width, height);
  }

  function drawWindows(ctx, width, height) {
    const wallX = 0;
    const windowWidth = 20;
    const windowHeight = 190;
    const frameRadius = 6;

    const usableTop = 80;
    const usableBottom = height - 80;

    const totalWindowHeight = windowHeight * 2;
    const totalFreeSpace = usableBottom - usableTop - totalWindowHeight;

    const gapBetween = totalFreeSpace * 0.6;
    const remainingSpace = totalFreeSpace - gapBetween;

    const gapTop = remainingSpace / 2;

    const topWindowY = usableTop + gapTop;
    const bottomWindowY = topWindowY + windowHeight + gapBetween;

    function drawSingleWindow(x, y) {
      drawRoundedRect(
        ctx,
        x,
        y,
        windowWidth,
        windowHeight,
        frameRadius,
        "#f1f5f9"
      );

      drawRoundedRect(
        ctx,
        x + 3,
        y + 3,
        windowWidth - 6,
        windowHeight - 6,
        4,
        "#bfe3ff"
      );

      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fillRect(x + windowWidth / 2 - 1, y + 10, 2, windowHeight - 20);

      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(x + 4, y + 8, 4, windowHeight - 16);
    }

    drawSingleWindow(wallX, topWindowY);
    drawSingleWindow(wallX, bottomWindowY);
  }
 
  function drawWindowLight(ctx, width, height) {
    const windowHeight = 190;
    const usableTop = 80;
    const usableBottom = height - 80;

    const totalWindowHeight = windowHeight * 2;
    const totalFreeSpace = usableBottom - usableTop - totalWindowHeight;

    const gapBetween = totalFreeSpace * 0.6;
    const remainingSpace = totalFreeSpace - gapBetween;

    const gapTop = remainingSpace / 2;

    const lightSources = [
      {
        x: 18,
        y: usableTop + gapTop + windowHeight / 2,
        spread: 300,
        length: 600
      },
      {
        x: 18,
        y: usableTop + gapTop + windowHeight + gapBetween + windowHeight / 2,
        spread: 300,
        length: 600
      }
    ];

    lightSources.forEach((source) => {
      const gradient = ctx.createLinearGradient(
        source.x,
        source.y,
        source.x + source.length,
        source.y + 40
      );

      gradient.addColorStop(0, "rgba(255, 248, 220, 0.20)");
      gradient.addColorStop(0.2, "rgba(255, 248, 220, 0.12)");
      gradient.addColorStop(0.5, "rgba(255, 248, 220, 0.06)");
      gradient.addColorStop(1, "rgba(255, 248, 220, 0)");

      ctx.fillStyle = gradient;

      ctx.beginPath();
      ctx.moveTo(source.x, source.y - 80);
      ctx.lineTo(source.x, source.y + 80);
      ctx.lineTo(source.x + source.length, source.y + source.spread);
      ctx.lineTo(source.x + source.length, source.y - source.spread);
      ctx.closePath();
      ctx.fill();
    });
  }

  function drawRoomFrame(ctx, width, height) {
    const wallThickness = 24;

    ctx.fillStyle = "#d6cec7";
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "rgba(0,0,0,0.15)";
    ctx.lineWidth = 6;

    ctx.strokeRect(
      wallThickness / 2,
      wallThickness / 2,
      width - wallThickness,
      height - wallThickness
    );

    ctx.save();

    ctx.beginPath();
    ctx.rect(
      wallThickness,
      wallThickness,
      width - wallThickness * 2,
      height - wallThickness * 2
    );

    ctx.clip();

    drawWoodFloor(
      ctx,
      width - wallThickness * 2,
      height - wallThickness * 2
    );

    ctx.restore();

    const shadowSize = 70;
    const shadowAlpha = 0.5;

    let gradient;

    gradient = ctx.createLinearGradient(
      0,
      wallThickness,
      0,
      wallThickness + shadowSize
    );

    gradient.addColorStop(0, `rgba(35,35,35,${shadowAlpha})`);
    gradient.addColorStop(1, "rgba(35,35,35,0)");

    ctx.fillStyle = gradient;

    ctx.fillRect(
      wallThickness,
      wallThickness,
      width - wallThickness * 2,
      shadowSize
    );

    gradient = ctx.createLinearGradient(
      0,
      height - wallThickness - shadowSize,
      0,
      height - wallThickness
    );

    gradient.addColorStop(0, "rgba(35,35,35,0)");
    gradient.addColorStop(1, `rgba(35,35,35,${shadowAlpha})`);

    ctx.fillStyle = gradient;

    ctx.fillRect(
      wallThickness,
      height - wallThickness - shadowSize,
      width - wallThickness * 2,
      shadowSize
    );

    gradient = ctx.createLinearGradient(
      wallThickness,
      0,
      wallThickness + shadowSize,
      0
    );

    gradient.addColorStop(0, `rgba(35,35,35,${shadowAlpha})`);
    gradient.addColorStop(1, "rgba(35,35,35,0)");

    ctx.fillStyle = gradient;

    ctx.fillRect(
      wallThickness,
      wallThickness,
      shadowSize,
      height - wallThickness * 2
    );

    gradient = ctx.createLinearGradient(
      width - wallThickness - shadowSize,
      0,
      width - wallThickness,
      0
    );

    gradient.addColorStop(0, "rgba(35,35,35,0)");
    gradient.addColorStop(1, `rgba(35,35,35,${shadowAlpha})`);

    ctx.fillStyle = gradient;

    ctx.fillRect(
      width - wallThickness - shadowSize,
      wallThickness,
      shadowSize,
      height - wallThickness * 2
    );
  }

  function drawTumba(ctx, x, y) {
    if (!tumbaImage.complete || tumbaImage.naturalWidth <= 0) return;

    const w = 120;
    const h = 95;

    ctx.drawImage(tumbaImage, x, y, w, h);
  }

  function drawTrash(ctx, x, y) {
    if (!trashImage.complete || trashImage.naturalWidth <= 0) return;

    const w = 42;
    const h = 52;

    ctx.drawImage(trashImage, x, y, w, h);
  }

  function drawDeskStatusIcons(ctx, x, y, status) {
    const iconY = y;
    const spacing = 16;

    const micX = x - spacing;
    const camX = x + spacing;

    function drawIconBubble(cx, cy, color) {
      drawRoundedRect(ctx, cx - 11, cy - 8, 22, 16, 5, color);
    }

    function drawMicIcon(cx, cy) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;

      ctx.beginPath();
      ctx.roundRect(cx - 3, cy - 5, 6, 10, 3);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy + 5);
      ctx.lineTo(cx, cy + 8);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx - 4.5, cy + 8);
      ctx.lineTo(cx + 4.5, cy + 8);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy + 1, 7, 0.3, Math.PI - 0.3, true);
      ctx.stroke();
    }

    function drawCamIcon(cx, cy) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;

      ctx.beginPath();
      ctx.roundRect(cx - 6, cy - 5, 10, 10, 2.5);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + 4, cy - 3);
      ctx.lineTo(cx + 8, cy - 5);
      ctx.lineTo(cx + 8, cy + 5);
      ctx.lineTo(cx + 4, cy + 3);
      ctx.closePath();
      ctx.stroke();
    }

    drawIconBubble(micX, iconY, status.micOn ? "#16a34a" : "#9ca3af");
    drawIconBubble(camX, iconY, status.camOn ? "#2563eb" : "#9ca3af");

    drawMicIcon(micX, iconY);
    drawCamIcon(camX, iconY);
  }

  function drawRaisedHand(ctx, x, y) {
    ctx.save();

    ctx.font = "24px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.shadowColor = "rgba(0,0,0,0.25)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;

    ctx.fillText("✋", x, y);

    ctx.restore();
  }

  function drawAvatar(ctx, x, y, occupant) {
    if (!occupant) return;

    const avatarSize = 80;
    const avatarX = x - avatarSize / 2;
    const avatarY = y - 17;

    if (studentAvatarImage.complete && studentAvatarImage.naturalWidth > 0) {
      ctx.drawImage(
        studentAvatarImage,
        avatarX,
        avatarY,
        avatarSize,
        avatarSize
      );
    }
  }

  function drawTeacherAvatar(ctx, x, y, teacher) {
    if (!teacher) return;
    if (!teacherAvatarImage.complete || teacherAvatarImage.naturalWidth <= 0) {
      return;
    }

    const avatarSize = 82;
    const avatarX = x - avatarSize / 2;
    const avatarY = y - 45;

    ctx.drawImage(
      teacherAvatarImage,
      avatarX,
      avatarY,
      avatarSize,
      avatarSize
    );
  }

  function drawTeacherDesk(ctx, x, y, isActive = false) {
    const w = 120;
    const h = 105;

    if (teacherDeskImage.complete && teacherDeskImage.naturalWidth > 0) {
      if (isActive) {
        ctx.shadowColor = "rgba(245, 158, 11, 0.45)";
        ctx.shadowBlur = 20;
      }

      ctx.drawImage(teacherDeskImage, x - w / 2, y - 35, w, h);

      ctx.shadowBlur = 0;
      ctx.shadowColor = "transparent";

      return;
    }

    drawRoundedRect(ctx, x - 44, y - 10, 88, 26, 8, "#6f4e37");
  }

  function drawStudentDesk(
    ctx,
    x,
    y,
    occupant,
    status,
    isActive = false,
    isSelected = false,
    handRaised = false
  ) {
    const w = 90;
    const h = 95;

    if (studentDeskImage.complete && studentDeskImage.naturalWidth > 0) {
      if (isActive) {
        ctx.shadowColor = "rgba(245, 158, 11, 0.45)";
        ctx.shadowBlur = 18;
      } else if (isSelected) {
        ctx.shadowColor = "rgba(37, 99, 235, 0.38)";
        ctx.shadowBlur = 20;
      }

      ctx.drawImage(studentDeskImage, x - w / 2, y - 30, w, h);

      ctx.shadowBlur = 0;
      ctx.shadowColor = "transparent";
    }

    drawAvatar(ctx, x, y, occupant);

    if (handRaised) {
      drawRaisedHand(ctx, x + 34, y + 24);
    }

    if (occupant) {
      drawDeskStatusIcons(ctx, x, y - 5, status);
    }
  }

  function drawSeatLabel(ctx, x, y, occupant, getParticipantName, isTeacher = false) {
    let text = "";

    if (occupant) text = getParticipantName(occupant);
    if (isTeacher && !occupant) text = "Преподаватель";

    if (!text) return;

    const labelY = y + (isTeacher ? 58 : 66);
    const bgColor = occupant ? getColorFromName(text) : "#6b7280";

    ctx.font = isTeacher ? "bold 13px Arial" : "12px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const textWidth = ctx.measureText(text).width;
    const paddingX = 10;
    const boxWidth = textWidth + paddingX * 2;
    const boxHeight = isTeacher ? 22 : 20;

    drawRoundedRect(
      ctx,
      x - boxWidth / 2,
      labelY - boxHeight / 2,
      boxWidth,
      boxHeight,
      8,
      bgColor
    );

    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, x, labelY);
  }

  function buildAudienceLayout(width, height, rows = 4, cols = 4) {
    const seats = [];
    
    const topOffset = 200;
    const bottomPadding = 70;

    const clusterWidth = width * 0.68;
    const centerShift = width * 0.07;
    const startX = (width - clusterWidth) / 2 + centerShift;

    const usableWidth = clusterWidth;
    const usableHeight = height - topOffset - bottomPadding;

    const colGap = (usableWidth / (cols - 1)) * 0.8;
    const rowGap = (usableHeight / (rows - 1)) * 0.85;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        seats.push({
          x: startX + c * colGap,
          y: topOffset + r * rowGap
        });
      }
    }

    return {
      seats,
      teacherSeat: { x: width / 2, y: 106 }
    };
  }

  function renderAudience(container, options = {}) {
    const {
      small = false,
      teacher = null,
      students = [],
      activeSpeakerId = null,
      selectedParticipantId = null,
      selectedPreviewMode = "camera",
      getParticipantName = (participant) =>
        participant?.user_name || participant?.userName || "Участник",
      getParticipantStatus = () => ({ micOn: false, camOn: false }),
      onParticipantInteract = null
    } = options;

    if (!container) return;

    container.innerHTML = "";
    container.style.position = "relative";
    container.style.overflow = "hidden";

    const canvas = document.createElement("canvas");

    canvas.style.width = small ? "100%" : "78%";
    canvas.style.height = "100%";
    canvas.style.margin = "0 auto";
    canvas.style.display = "block";

    container.appendChild(canvas);

    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    //const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const dpr = 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    drawRoomFrame(ctx, width, height);

    if (!small) {
      drawTumba(ctx, width - 400, 20);
      drawTrash(ctx, width - 430, 52);
    }

    drawWindows(ctx, width, height);
    drawWindowLight(ctx, width, height);

    const rows = small ? 2 : 4;
    const cols = small ? 2 : 4;

    const { seats, teacherSeat } = buildAudienceLayout(width, height, rows, cols);

    const teacherStatus = teacher
      ? getParticipantStatus(teacher)
      : { micOn: false, camOn: false };

    const teacherActive =
      !!teacher &&
      teacher.session_id === activeSpeakerId &&
      teacherStatus.micOn;

    drawTeacherDesk(ctx, teacherSeat.x, teacherSeat.y, teacherActive);
    drawTeacherAvatar(ctx, teacherSeat.x, teacherSeat.y, teacher);
    drawSeatLabel(
      ctx,
      teacherSeat.x,
      teacherSeat.y,
      teacher,
      getParticipantName,
      true
    );

    const hitAreas = [];

    seats.forEach((seat, i) => {
      const occupant = students[i] || null;
      const handRaised = occupant?.handRaised || false;

      const status = occupant
        ? getParticipantStatus(occupant)
        : { micOn: false, camOn: false };

      const isActive =
        !!occupant &&
        occupant.session_id === activeSpeakerId &&
        status.micOn;

      const isSelected =
        !!occupant &&
        occupant.session_id === selectedParticipantId;

      drawStudentDesk(
        ctx,
        seat.x,
        seat.y,
        occupant,
        status,
        isActive,
        isSelected,
        handRaised
      );

      drawSeatLabel(ctx, seat.x, seat.y, occupant, getParticipantName, false);

      if (occupant) {
        hitAreas.push({
          sessionId: occupant.session_id,
          avatar: {
            type: "camera",
            x: seat.x,
            y: seat.y + 23,
            r: 28
          },
          desk: {
            type: "screen",
            x: seat.x - 45,
            y: seat.y - 30,
            w: 90,
            h: 46
          }
        });
      }
    });

    if (typeof onParticipantInteract === "function" && !small) {
      canvas.style.cursor = "pointer";

      canvas.onclick = (event) => {
        const bounds = canvas.getBoundingClientRect();
        const clickX = event.clientX - bounds.left;
        const clickY = event.clientY - bounds.top;

        for (const area of hitAreas) {
          const dx = clickX - area.avatar.x;
          const dy = clickY - area.avatar.y;

          if (dx * dx + dy * dy <= area.avatar.r * area.avatar.r) {
            onParticipantInteract({
              sessionId: area.sessionId,
              mode: "camera"
            });
            return;
          }

          if (
            clickX >= area.desk.x &&
            clickX <= area.desk.x + area.desk.w &&
            clickY >= area.desk.y &&
            clickY <= area.desk.y + area.desk.h
          ) {
            onParticipantInteract({
              sessionId: area.sessionId,
              mode: "screen"
            });
            return;
          }
        }
      };
    } else {
      canvas.onclick = null;
    }

    const label = document.createElement("div");
    label.className = "stage-label";
    label.textContent = small ? "Аудитория" : "Графическая аудитория";

    container.appendChild(label);
  }

  window.EduSpaceAudience = {
    renderAudience
  };
})();