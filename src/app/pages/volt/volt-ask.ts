import type { Locale } from '../../core/messages';
import { goodOnes, type VoltPlay } from './volt-game';
import { voltText, type VoltMessageKey } from './volt-messages';
import { PLANS } from './volt-plans';
import type { WireGoal } from './volt-stages';

const GOALS: Readonly<Partial<Record<WireGoal, VoltMessageKey>>> = {
  bright: 'askBright',
  switch: 'askSwitch',
  own: 'askOwn',
  both: 'askBoth',
  either: 'askEither',
};

/** What the child is asked in this house; the game and its films say the same. */
export function askText(locale: Locale, play: VoltPlay): string {
  const { task } = play;
  const say = (key: VoltMessageKey, values = {}) => voltText(locale, key, values);
  switch (task.kind) {
    case 'wire':
      return say(GOALS[task.goal] ?? (task.rooms > 1 ? 'askLit2' : 'askLit1'));
    case 'gap': {
      const n = goodOnes(play).length;
      if (task.want === 'leads') return say(n > 1 ? 'askLeads' : 'askLeadsOne', { n });
      return say(n > 1 ? 'askStops' : 'askStopsOne', { n });
    }
    case 'guess':
      if (task.out.length) return say('askGuessOut');
      return say(PLANS[task.plan].rooms > 1 ? 'askGuess' : 'askGuessOne');
    case 'fault':
      return say('askFault');
    case 'where':
      return say('askWhere');
    case 'press':
      return say(PLANS[task.plan].rooms > 1 ? 'askPress' : 'askPressOne');
  }
}
