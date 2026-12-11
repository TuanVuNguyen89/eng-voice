import Mascot from './Mascot';
import { SCENE_ART, SCENE_DEFS } from '@shared/scene';
import './scene.css';

/** The scene's gradients and filters. Render once, near the root, before any <Scene>. */
export function SceneDefs() {
  return (
    <svg width="0" height="0" className="scene-defs" aria-hidden="true">
      <g dangerouslySetInnerHTML={{ __html: SCENE_DEFS }} />
    </svg>
  );
}

/**
 * The painted meadow at the bottom of a screen. Decorative: hidden from screen readers.
 * height: 'tall' (about the lower half, behind the screen) or 'footer' (a strip at the end of a
 * scrolling page, so long lists never sit on top of it).
 * sao: { x, y, size } puts Sao on the hill (x, y in % from the bottom left); say: a speech bubble.
 * mood: Sao's mood (see Mascot).
 */
export default function Scene({ height = 'tall', sao, say, mood = 'idle', className = '' }) {
  return (
    <div
      className={`scene scene-${height} ${className}`.trim()}
      aria-hidden="true"
      style={
        sao ? { '--sao-x': `${sao.x}%`, '--sao-y': `${sao.y}%`, '--sao-size': `${sao.size}px` } : undefined
      }
    >
      <svg
        className="scene-land"
        viewBox="0 0 1440 560"
        preserveAspectRatio="xMidYMax slice"
        dangerouslySetInnerHTML={{ __html: SCENE_ART }}
      />
      {sao && (
        <span className="scene-sao">
          <span className="bob">
            <Mascot mood={mood} size={sao.size} decorative />
          </span>
        </span>
      )}
      {sao && say && <span className="scene-say">{say}</span>}
    </div>
  );
}
