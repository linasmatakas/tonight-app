import React from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';
import { Button } from '#shared/ui/Button';
import { Card } from '#shared/ui/Card';
import { Icon } from '#shared/ui/Icon';
import { Row } from '#shared/ui/layout/Row';
import { Stack } from '#shared/ui/layout/Stack';
import {
  ButtonSize,
  ButtonVariant,
  CardVariant,
  IconSize,
  IconTone,
} from '#shared/types';

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage?: string;
}

/**
 * Root React Error Boundary catching unexpected render crashes and failed
 * lazy-chunk loads with in-place retry and full-reload recovery paths.
 * Uses direct leaf `#shared/ui/*` imports to avoid pulling the full UI barrel
 * into the initial bundle.
 */
export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  public state: AppErrorBoundaryState = {
    hasError: false,
    errorMessage: undefined,
  };

  public static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'An unexpected error interrupted the page.';
    return {
      hasError: true,
      errorMessage: message,
    };
  }

  private actionReset = () => {
    this.setState({ hasError: false, errorMessage: undefined });
  };

  private actionReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  public render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-app-surface p-6">
        <Card variant={CardVariant.SUBTLE} padded className="w-full max-w-md shadow-xl">
          <Stack lg className="items-center text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-danger-line bg-danger-surface">
              <Icon icon={AlertTriangle} size={IconSize.LG} tone={IconTone.DANGER} />
            </span>

            <Stack xs>
              <h1 className="text-heading font-bold text-content-primary">
                Something went wrong
              </h1>
              <p className="text-body-small text-content-muted">
                {this.state.errorMessage || 'An unexpected error interrupted the page.'}
              </p>
            </Stack>

            <Row sm wrap className="justify-center">
              <Button
                variant={ButtonVariant.PRIMARY}
                size={ButtonSize.MD}
                leftIcon={<Icon icon={RotateCcw} size={IconSize.SM} />}
                onClick={this.actionReset}
              >
                Try Again
              </Button>
              <Button
                variant={ButtonVariant.SECONDARY}
                size={ButtonSize.MD}
                leftIcon={<Icon icon={RefreshCw} size={IconSize.SM} />}
                onClick={this.actionReload}
              >
                Reload Page
              </Button>
            </Row>
          </Stack>
        </Card>
      </div>
    );
  }
}
