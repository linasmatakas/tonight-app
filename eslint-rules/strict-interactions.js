/**
 * Custom ESLint Plugin: strict-interactions
 *
 * Enforces named action* / listen* methods for UI interactions and disallows inline
 * functions in JSX event handlers across the codebase.
 */

export const enforceActionMethodsRule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Enforce named action* / listen* methods for UI interactions with no inline functions in JSX',
    },
    schema: [],
    messages: {
      noInlineFunction:
        'Inline functions in JSX event handlers are forbidden. Move to a named method starting with "action" (or "listen") or use a curried action.',
      invalidHandlerName:
        'Event handler "{{name}}" must start with "action", "listen", or be an "on" prop.',
      invalidCurriedCall:
        'Invoked event handler "{{name}}" must start with "action" or "listen".',
    },
  },
  create(context) {
    function validateExpression(expr, node) {
      if (!expr) {
        return;
      }

      // Prohibit inline closures (() => ... or function() { ... })
      if (expr.type === 'ArrowFunctionExpression' || expr.type === 'FunctionExpression') {
        context.report({
          node,
          messageId: 'noInlineFunction',
        });
        return;
      }

      // Direct identifiers: actionClick, listenScroll, onDismiss, etc.
      if (expr.type === 'Identifier') {
        const name = expr.name;
        if (name === 'undefined' || name === 'null') {
          return;
        }
        const valid =
          /^action[A-Z0-9]/.test(name) ||
          /^listen[A-Z0-9]/.test(name) ||
          /^on[A-Z0-9]/.test(name);
        if (!valid) {
          context.report({
            node,
            messageId: 'invalidHandlerName',
            data: { name },
          });
        }
        return;
      }

      // Curried calls: actionSelect(id), actions.actionSelect(id), etc.
      if (expr.type === 'CallExpression') {
        if (expr.callee.type === 'Identifier') {
          const name = expr.callee.name;
          const valid = /^action[A-Z0-9]/.test(name) || /^listen[A-Z0-9]/.test(name);
          if (!valid) {
            context.report({
              node,
              messageId: 'invalidCurriedCall',
              data: { name },
            });
          }
        } else if (expr.callee.type === 'MemberExpression') {
          const prop = expr.callee.property;
          if (prop && prop.type === 'Identifier') {
            const name = prop.name;
            const valid = /^action[A-Z0-9]/.test(name) || /^listen[A-Z0-9]/.test(name);
            if (!valid) {
              context.report({
                node,
                messageId: 'invalidCurriedCall',
                data: { name },
              });
            }
          }
        }
        return;
      }

      // Member expressions: props.onClose, handlers.actionSubmit, etc.
      if (expr.type === 'MemberExpression') {
        const prop = expr.property;
        if (prop && prop.type === 'Identifier') {
          const name = prop.name;
          const valid =
            /^action[A-Z0-9]/.test(name) ||
            /^listen[A-Z0-9]/.test(name) ||
            /^on[A-Z0-9]/.test(name);
          if (!valid) {
            context.report({
              node,
              messageId: 'invalidHandlerName',
              data: { name },
            });
          }
        }
        return;
      }

      // Ternaries: condition ? actionA : actionB
      if (expr.type === 'ConditionalExpression') {
        validateExpression(expr.consequent, node);
        validateExpression(expr.alternate, node);
        return;
      }

      // Logicals: isEnabled && actionSubmit
      if (expr.type === 'LogicalExpression') {
        validateExpression(expr.left, node);
        validateExpression(expr.right, node);
        return;
      }
    }

    return {
      JSXAttribute(node) {
        const propName = node.name && node.name.name;
        if (typeof propName === 'string' && /^on[A-Z]/.test(propName)) {
          if (node.value && node.value.type === 'JSXExpressionContainer') {
            validateExpression(node.value.expression, node);
          }
        }
      },
    };
  },
};

export const strictInteractionsPlugin = {
  meta: {
    name: 'strict-interactions',
    version: '1.0.0',
  },
  rules: {
    'enforce-action-methods': enforceActionMethodsRule,
  },
};
