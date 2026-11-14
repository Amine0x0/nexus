import AuthBranding from './components/AuthBranding';
import AuthCard from './components/AuthCard';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ThemeToggle } from '../../theme/ThemeToggle';

export default function AuthPage() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');

  return (
    <div className="min-h-screen flex flex-col bg-bg-main">
      <main className="relative flex-1 w-full px-gutter-desktop pt-space-md">
        <div className="absolute right-gutter-desktop top-space-md z-10">
          <ThemeToggle />
        </div>
        <div className="relative w-full rounded-2xl overflow-hidden border border-outline bg-surface-container-lowest">
          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-0 min-h-[calc(100vh-7.5rem)]">
            <AuthBranding />
            <AuthCard activeTab={activeTab} onTabChange={setActiveTab} />
          </div>
        </div>
      </main>
      <footer className="text-center font-label-sm text-label-sm text-text-muted py-space-md">
        <a href="/privacy" className="hover:text-text-main transition-colors">
          {t('auth.footer.privacy', 'Privacy Policy')}
        </a>
        <span className="mx-space-xs text-outline-variant">·</span>
        <a href="/terms" className="hover:text-text-main transition-colors">
          {t('auth.footer.terms', 'Terms of Service')}
        </a>
      </footer>
    </div>
  );
}

/**
 * How does React actually store the value?
This is the most interesting question, and it gets at how React works internally.

React doesn't store state "in" your component function. Your component function runs fresh on every render — all its local variables are recreated from scratch. So activeTab can't just be a regular variable; it would be reinitialized to 'signin' every time the component ran.

Instead, React keeps a hook list attached to each component instance. When React renders a component for the first time, it creates an empty list. Every time the component calls useState, React stores the value in the next slot in that list and hands back a getter and a setter for that slot.

When the component re-renders, React reuses the same list. useState is called again, but instead of creating a new slot, it reads from the slot it created last time. That's how activeTab "remembers" its value between renders — it's not stored in your function; it's stored in React's internal list for that component, indexed by the order in which you called useState.

This is why there's a famous React rule: never call hooks conditionally, or in a different order between renders. If you wrote if (someCondition) { useState(...) }, React would call a different number of hooks on different renders, and the list positions would get out of sync. React relies on the order of hook calls to match up slots across renders. Same order every time, and the slots align.


 */

/**
 * 1. class becomes className.
class="foo" → className="foo". This is the most common change. class is a reserved word in JavaScript, so React uses className instead.

2. Every self-closing tag must actually close.
In HTML, <img src="..." > works. In JSX, you must write <img src="..." />. Same for <input />, <br />, <link />, <meta />. If you forget, the compiler errors.

3. Inline styles and event handlers use JavaScript syntax.
Your AuthBranding has no onclick or style="" attributes, so you can skip this concern for now. But if you see them, they become onClick={...} and style={{ ... }}.

4. Attribute names in JSX use camelCase.
tabindex → tabIndex, onclick → onClick, for → htmlFor. Again, not applicable to AuthBranding (mostly static markup), but worth knowing.

5. Comments must be inside curly braces.
HTML <!-- comment --> becomes JSX . Or just delete the comments. Your call.6. The image path.Your old HTML used src="../../assets/logoNexus.png". That relative path won't work in React. Since you moved the logo to frontend/public/, use src="/logoNexus.png" — an absolute path from the site root. Vite serves everything in public/ from /, so this works from any route.

 * 
 * 
 * 
 */
