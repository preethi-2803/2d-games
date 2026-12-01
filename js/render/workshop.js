/**
 * WorkshopRenderer
 * Draws the 2D side-view steampunk acoustic workshop:
 * background, chasm, wooden/metal benches, target node, and brass theodolite rig.
 */

export class WorkshopRenderer {
  render(ctx, level, theodolite, viaduct = null, tension = null) {
    this._drawBackground(ctx, level.worldWidth, level.worldHeight);
    this._drawChasm(ctx, level.chasm, level.worldHeight);
    this._drawBenches(ctx, level.benches);
    this._drawStrings(ctx, tension);
    this._drawNodes(ctx, level.nodes, level.benches, viaduct);
    this._drawTheodolite(ctx, theodolite);
  }

  _drawBackground(ctx, w, h) {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#16110d');
    bgGrad.addColorStop(0.65, '#241b14');
    bgGrad.addColorStop(1, '#120d0a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle steampunk blueprint grid
    ctx.strokeStyle = 'rgba(168, 122, 68, 0.09)';
    ctx.lineWidth = 1;
    const gridSize = 50;
    for (let x = 0; x <= w; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Overhead acoustic workshop beam & pipes
    ctx.fillStyle = '#2d2219';
    ctx.fillRect(0, 0, w, 28);
    ctx.fillStyle = '#7c5832';
    ctx.fillRect(0, 28, w, 4);
  }

  _drawChasm(ctx, chasm, worldHeight) {
    const chasmWidth = chasm.xEnd - chasm.xStart;
    const chasmGrad = ctx.createLinearGradient(0, chasm.yTop, 0, worldHeight);
    chasmGrad.addColorStop(0, '#0d0907');
    chasmGrad.addColorStop(1, '#040302');
    ctx.fillStyle = chasmGrad;
    ctx.fillRect(chasm.xStart, chasm.yTop, chasmWidth, worldHeight - chasm.yTop);

    // Subtle depth markers along chasm walls
    ctx.strokeStyle = 'rgba(180, 120, 60, 0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(chasm.xStart, chasm.yTop);
    ctx.lineTo(chasm.xStart, worldHeight);
    ctx.moveTo(chasm.xEnd, chasm.yTop);
    ctx.lineTo(chasm.xEnd, worldHeight);
    ctx.stroke();
  }

  _drawBenches(ctx, benches) {
    for (const bench of benches) {
      // Wooden bench body
      const woodGrad = ctx.createLinearGradient(0, bench.y, 0, bench.y + bench.height);
      woodGrad.addColorStop(0, '#4a3222');
      woodGrad.addColorStop(1, '#261910');
      ctx.fillStyle = woodGrad;
      ctx.fillRect(bench.x, bench.y, bench.width, bench.height);

      // Brass/iron top plate
      ctx.fillStyle = '#8c6239';
      ctx.fillRect(bench.x, bench.y, bench.width, 10);
      ctx.fillStyle = '#c89d66';
      ctx.fillRect(bench.x, bench.y, bench.width, 3);

      // Rivets along top plate
      ctx.fillStyle = '#e8dcc4';
      for (let rx = bench.x + 18; rx < bench.x + bench.width - 10; rx += 42) {
        ctx.beginPath();
        ctx.arc(rx, bench.y + 6, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawStrings(ctx, tension) {
    if (!tension || !tension.strings || tension.strings.length === 0) return;

    const t = tension.tension;
    let color = '#5eead4'; // Calm (<45%)
    if (t > tension.config.blockThreshold) {
      color = '#ef4444'; // Critical (>70%, blocking)
    } else if (t >= 45) {
      color = '#f59e0b'; // Warning (45%-70%)
    }

    for (const s of tension.strings) {
      if (s.isSnapped) {
        // Draw faint dashed snapped indicator
        ctx.save();
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      // Anchor pins
      ctx.fillStyle = '#d4a259';
      ctx.beginPath();
      ctx.arc(s.x1, s.y1, 4, 0, Math.PI * 2);
      ctx.arc(s.x2, s.y2, 4, 0, Math.PI * 2);
      ctx.fill();

      // Vibrating string
      const amp = (t / 100) * 6;
      const midX = (s.x1 + s.x2) / 2 + Math.sin(tension.elapsed * 32) * amp;
      const midY = (s.y1 + s.y2) / 2;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = t > tension.config.blockThreshold ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.quadraticCurveTo(midX, midY, s.x2, s.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawNodes(ctx, nodes, benches, viaduct) {
    for (const node of nodes) {
      const isLocked = viaduct?.lockedViaduct?.nodeId === node.id;
      const supportingBench = (benches || []).find(
        (b) => node.x >= b.x && node.x <= b.x + b.width
      );
      const baseY = supportingBench ? supportingBench.y : 470;
      const pedestalTop = node.y + node.radius - 2;
      const pedestalHeight = Math.max(0, baseY - pedestalTop);

      // Mounting pedestal
      ctx.fillStyle = '#5c4028';
      ctx.fillRect(node.x - 6, pedestalTop, 12, pedestalHeight);

      // Outer brass ring
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#3b2b1d';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = isLocked ? '#fbbf24' : '#d4a259';
      ctx.stroke();

      // Inner acoustic core
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = isLocked ? '#fde047' : '#5eead4';
      ctx.fill();
    }
  }

  _drawTheodolite(ctx, theodolite) {
    const { x, y, angle } = theodolite;

    // Tripod / brass base
    ctx.strokeStyle = '#8c6239';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x - 18, y + 24);
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x + 18, y + 24);
    ctx.stroke();

    // Base plate
    ctx.fillStyle = '#c89d66';
    ctx.fillRect(x - 22, y + 21, 44, 5);

    // Protractor arc
    ctx.beginPath();
    ctx.arc(x, y, 22, -Math.PI * 0.45, Math.PI * 0.25);
    ctx.strokeStyle = 'rgba(212, 162, 89, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Rotating transit scope
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Scope barrel
    ctx.fillStyle = '#d4a259';
    ctx.fillRect(-14, -6, 46, 12);
    ctx.fillStyle = '#8c6239';
    ctx.fillRect(24, -8, 10, 16);

    // Lens glow
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(32, -5, 4, 10);

    ctx.restore();

    // Center pivot
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#e8dcc4';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#5c4028';
    ctx.stroke();
  }
}
