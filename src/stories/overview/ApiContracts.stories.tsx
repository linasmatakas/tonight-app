import React, { useMemo, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Server } from 'lucide-react';
import apiContracts from 'virtual:api-contracts';
import dbLineage from 'virtual:db-lineage';
import { ApiEndpointDomain, TypeModelKind, type ApiEndpointContractItem } from '#storybook/overview/apiContractsTypes';
import { OverviewHeader } from '#storybook/overview/OverviewHeader';
import { distributeModelsIntoColumns, getModelElementId } from './apiContracts/apiContractsUiUtils';
import { EndpointInspector } from './apiContracts/EndpointInspector';
import { EndpointListPane } from './apiContracts/EndpointListPane';

function ApiContractsDashboard(): React.ReactElement {
  const { endpoints, summary, meta } = apiContracts;

  const [selectedId, setSelectedId] = useState<string>(
    () => endpoints.find((e) => e.clientCalls.length > 0)?.id ?? endpoints[0]?.id ?? '',
  );
  const [highlightedModel, setHighlightedModel] = useState<string | undefined>(undefined);

  const groupedByDomain = useMemo(() => {
    const groups = new Map<ApiEndpointDomain, ApiEndpointContractItem[]>();
    for (const ep of endpoints) {
      const list = groups.get(ep.domain) ?? [];
      list.push(ep);
      groups.set(ep.domain, list);
    }
    return Array.from(groups.entries());
  }, [endpoints]);

  const selectedEndpoint = useMemo(
    () => endpoints.find((ep) => ep.id === selectedId) ?? endpoints[0],
    [endpoints, selectedId],
  );

  const selectedDbLineage = useMemo(
    () => (selectedEndpoint ? dbLineage.endpoints.find((ep) => ep.id === selectedEndpoint.id) : undefined),
    [selectedEndpoint],
  );

  const knownModelsMap = useMemo(() => {
    const map = new Map<string, TypeModelKind>();
    for (const m of selectedEndpoint?.nestedModels ?? []) {
      map.set(m.name, m.kind);
    }
    return map;
  }, [selectedEndpoint]);

  const { leftModels, rightModels } = useMemo(
    () => distributeModelsIntoColumns(selectedEndpoint?.nestedModels ?? []),
    [selectedEndpoint],
  );

  const placeErrorsOnRight = useMemo(() => {
    const reqCount = selectedEndpoint?.server?.requestFields.length ?? 0;
    const resCount = selectedEndpoint?.server?.responses[0]?.fields.length ?? 0;
    return reqCount > resCount;
  }, [selectedEndpoint]);

  const actionSelectEndpoint = (endpointId: string) => () => {
    setSelectedId(endpointId);
    setHighlightedModel(undefined);
  };

  const actionJumpToModel = (modelName: string) => {
    setHighlightedModel(modelName);
    const el = document.getElementById(getModelElementId(modelName));
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      <OverviewHeader
        icon={<Server className="h-4 w-4 text-lime-400 shrink-0" />}
        title="API Contracts & Endpoint Alignment"
        metrics={[
          <span key="endpoints" className="text-zinc-300 whitespace-nowrap tabular-nums">
            {summary.totalEndpoints} endpoints
          </span>,
          <span key="matched" className="font-semibold text-indigo-400 whitespace-nowrap tabular-nums">
            {summary.matchedCount} matched
          </span>,
          <span key="server-only" className="text-zinc-400 whitespace-nowrap tabular-nums">
            {summary.serverOnlyCount} server-only
          </span>,
          <span
            key="unmatched"
            className={`whitespace-nowrap tabular-nums ${
              summary.clientMismatchCount === 0 ? 'text-zinc-400' : 'font-semibold text-rose-400'
            }`}
          >
            {summary.clientMismatchCount} unmatched client calls
          </span>,
          <span
            key="schema-drift"
            className={`whitespace-nowrap tabular-nums ${
              summary.schemaDriftCount === 0 ? 'text-zinc-400' : 'font-semibold text-rose-400'
            }`}
          >
            {summary.schemaDriftCount} schema drift
          </span>,
        ]}
      />

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        <EndpointListPane
          groupedByDomain={groupedByDomain}
          domainLabels={meta?.domainLabels}
          selectedEndpointId={selectedEndpoint?.id}
          actionSelectEndpoint={actionSelectEndpoint}
        />

        <EndpointInspector
          selectedEndpoint={selectedEndpoint}
          dbLineage={selectedDbLineage}
          highlightedModel={highlightedModel}
          knownModelsMap={knownModelsMap}
          leftModels={leftModels}
          rightModels={rightModels}
          placeErrorsOnRight={placeErrorsOnRight}
          errorStatusMeta={meta?.errorStatusMeta}
          actionJumpToModel={actionJumpToModel}
        />
      </div>
    </div>
  );
}

const meta: Meta<typeof ApiContractsDashboard> = {
  title: 'Overview/API Contracts',
  component: ApiContractsDashboard,
  parameters: {
    controls: { disable: true },
    actions: { disable: true },
    interactions: { disable: true },
    a11y: { disable: true },
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof ApiContractsDashboard>;

export const ApiContracts: Story = {
  name: 'API Contracts',
};
