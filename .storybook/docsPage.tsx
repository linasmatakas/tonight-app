import React, { useLayoutEffect, useState } from 'react';
import {
  Title,
  Subtitle,
  Description,
  Source,
  useOf,
} from '@storybook/blocks';
import { addons } from 'storybook/internal/preview-api';
import { SNIPPET_RENDERED } from 'storybook/internal/docs-tools';
import { ThemeProvider, themes, typography } from '@storybook/theming';
import { Code2 } from 'lucide-react';
import { ToastProvider } from '../src/context/ToastContext';
import { ToastContainer } from '../src/components/shell/ToastContainer';
import {
  applyEnumLabels,
  extractVariantCode,
  type DocVariantItem,
  type StoryArgTypes,
} from '../src/stories/storybookDocs';

const darkThemeWithTypography = {
  ...themes.dark,
  typography,
};

const SafeSourceBlock: React.FC<{
  code: string;
  language?: React.ComponentProps<typeof Source>['language'];
}> = ({ code, language = 'tsx' }) => (
  <ThemeProvider theme={darkThemeWithTypography}>
    <Source code={code} language={language} format={true} />
  </ThemeProvider>
);

const DocExampleBlock: React.FC<{ variant: DocVariantItem }> = ({ variant }) => {
  const [showCode, setShowCode] = useState(false);
  const resolvedCode = variant.code ?? extractVariantCode(variant.title);

  const actionToggleCode = () => {
    setShowCode((prev) => !prev);
  };

  return (
    <div className="my-5 rounded-xl border border-zinc-800 bg-zinc-950 shadow-md overflow-hidden">
      <div className="px-5 py-3 border-b border-zinc-800/80 bg-zinc-900/60">
        <h4 className="text-sm font-semibold text-zinc-100 m-0">{variant.title}</h4>
        {variant.description ? (
          <div className="text-xs text-zinc-300 mt-1.5 leading-relaxed [&_ul]:list-disc [&_ul]:pl-4 [&_ul]:mt-1.5 [&_ul]:space-y-1 [&_li]:text-zinc-300 [&_code]:text-violet-300 [&_code]:bg-zinc-800/80 [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[11px] [&_strong]:text-zinc-100">
            {variant.description}
          </div>
        ) : undefined}
      </div>

      <div className="p-6 bg-zinc-950 text-zinc-100 flex items-center min-h-[72px]">
        <div className="w-full">{variant.render()}</div>
      </div>

      {resolvedCode ? (
        <>
          <div className="px-4 py-2 bg-zinc-900/60 border-t border-zinc-800/70 flex justify-end">
            <button
              type="button"
              onClick={actionToggleCode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-zinc-300 bg-zinc-800 hover:bg-zinc-700 hover:text-zinc-100 border border-zinc-700 rounded-md transition-colors cursor-pointer"
            >
              <Code2 className="h-3.5 w-3.5 text-violet-400" />
              <span>{showCode ? 'Hide code' : 'Show code'}</span>
            </button>
          </div>

          {showCode ? (
            <div className="border-t border-zinc-800 [&_.docblock-source]:!my-0 [&_.docblock-source]:!rounded-none [&_.docblock-source]:!border-0">
              <SafeSourceBlock code={resolvedCode} language="tsx" />
            </div>
          ) : undefined}
        </>
      ) : undefined}
    </div>
  );
};

export const PlaygroundCodeWrapper: React.FC<{
  storyId: string;
  argTypes?: StoryArgTypes;
  customCode?: string;
  children: React.ReactNode;
}> = ({ storyId, argTypes, customCode, children }) => {
  const [showCode, setShowCode] = useState(false);
  const [renderedSnippet, setRenderedSnippet] = useState('');

  useLayoutEffect(() => {
    const channel = addons.getChannel();
    const listenSnippetRendered = (payload: { id: string; source: string }) => {
      if (payload.id === storyId) {
        setRenderedSnippet(payload.source);
      }
    };
    channel.on(SNIPPET_RENDERED, listenSnippetRendered);
    return () => {
      channel.off(SNIPPET_RENDERED, listenSnippetRendered);
    };
  }, [storyId]);

  const code = customCode || applyEnumLabels(renderedSnippet, argTypes);

  const actionToggleCode = () => {
    setShowCode((prev) => !prev);
  };

  return (
    <div className="w-full max-w-[600px] mx-auto py-6">
      <div data-story-a11y-root="true" className="w-full py-2">
        {children}
      </div>

      {code ? (
        <div className="mt-4 flex flex-col items-end">
          <button
            type="button"
            onClick={actionToggleCode}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-zinc-300 bg-zinc-800 hover:bg-zinc-700 hover:text-zinc-100 border border-zinc-700 rounded-md transition-colors cursor-pointer"
          >
            <Code2 className="h-3.5 w-3.5 text-violet-400" />
            <span>{showCode ? 'Hide code' : 'Show code'}</span>
          </button>

          {showCode ? (
            <div className="w-full mt-3 rounded-lg overflow-hidden border border-zinc-800 shadow-xl [&_.docblock-source]:!my-0 [&_.docblock-source]:!rounded-none [&_.docblock-source]:!border-0">
              <SafeSourceBlock code={code} language="tsx" />
            </div>
          ) : undefined}
        </div>
      ) : undefined}
    </div>
  );
};

export const CustomDocsPage: React.FC = () => {
  const resolvedOf = useOf('meta', ['meta']);
  const docsParams = resolvedOf.preparedMeta.parameters?.docs as
    | {
        variants?: DocVariantItem[];
      }
    | undefined;

  const variants = docsParams?.variants;

  return (
    <ToastProvider>
      <ToastContainer />
      <div className="sb-unstyled max-w-5xl text-zinc-100">
        <div className="mb-8 border-b border-zinc-800 pb-6 [&_.sbdocs-title]:!text-zinc-50 [&_.sbdocs-title]:!font-bold [&_.sbdocs-subtitle]:!text-zinc-200 [&_p]:!text-zinc-200 [&_p]:!text-sm [&_p]:!leading-relaxed [&_li]:!text-zinc-200 [&_code]:!text-violet-300 [&_code]:!bg-zinc-900 [&_code]:!border [&_code]:!border-zinc-700/80 [&_code]:!px-1.5 [&_code]:!py-0.5 [&_code]:!rounded [&_code]:!text-xs [&_strong]:!text-white">
          <Title />
          <Subtitle />
          <Description />
        </div>

        {variants && variants.length > 0 ? (
          <section className="mt-6">
            <div className="border-b border-zinc-800 pb-2.5 mb-5">
              <h3 className="text-base font-bold text-zinc-100 tracking-tight m-0">
                Component Examples &amp; Variants
              </h3>
            </div>
            {variants.map((variant) => (
              <DocExampleBlock key={variant.title} variant={variant} />
            ))}
          </section>
        ) : undefined}
      </div>
    </ToastProvider>
  );
};
