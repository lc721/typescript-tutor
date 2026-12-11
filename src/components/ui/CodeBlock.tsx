import { Highlight, type PrismTheme } from 'prism-react-renderer';

const codeTheme: PrismTheme = {
  plain: {
    color: '#f4efe6',
    backgroundColor: 'transparent',
  },
  styles: [
    { types: ['comment', 'prolog', 'doctype', 'cdata'], style: { color: '#a39886', fontStyle: 'italic' } },
    { types: ['keyword', 'builtin'], style: { color: '#f0b429' } },
    { types: ['string', 'char', 'inserted', 'attr-value'], style: { color: '#9ad7d1' } },
    { types: ['function'], style: { color: '#f6d7a8' } },
    { types: ['number', 'boolean', 'constant'], style: { color: '#f0b0a8' } },
    { types: ['operator', 'punctuation'], style: { color: '#e4dccd' } },
    { types: ['class-name', 'maybe-class-name', 'tag'], style: { color: '#f6d7a8' } },
    { types: ['property', 'attr-name'], style: { color: '#f6d7a8' } },
  ],
};

interface CodeBlockProps {
  code: string;
  activeLine?: number | null;
  onLineClick?: (line: number) => void;
}

export function CodeBlock({ code, activeLine = null, onLineClick }: CodeBlockProps) {
  const clickable = onLineClick !== undefined;

  return (
    <div className="code-scroll">
      <Highlight theme={codeTheme} code={code} language="tsx">
        {({ style, tokens, getLineProps, getTokenProps }) => (
          <pre className="code" style={style}>
            {tokens.map((line, lineIndex) => {
              const lineNumber = lineIndex + 1;
              const lineProps = getLineProps({ line });
              const active = activeLine === lineNumber;
              return (
                <div
                  key={lineNumber}
                  {...lineProps}
                  className={`code-line${active ? ' is-active' : ''}${clickable ? ' is-clickable' : ''} ${lineProps.className}`}
                  role={clickable ? 'button' : undefined}
                  tabIndex={clickable ? 0 : undefined}
                  aria-label={clickable ? `Line ${lineNumber}` : undefined}
                  aria-pressed={clickable ? active : undefined}
                  onClick={clickable ? () => onLineClick(lineNumber) : undefined}
                  onKeyDown={
                    clickable
                      ? (event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            onLineClick(lineNumber);
                          }
                        }
                      : undefined
                  }
                >
                  <span className="gutter" aria-hidden="true">
                    {lineNumber}
                  </span>
                  <span className="code-text">
                    {line.map((token, tokenIndex) => (
                      <span key={tokenIndex} {...getTokenProps({ token })} />
                    ))}
                  </span>
                </div>
              );
            })}
          </pre>
        )}
      </Highlight>
    </div>
  );
}
