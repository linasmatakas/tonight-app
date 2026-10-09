import React from 'react';
import { Home, Building2 } from 'lucide-react';
import { PlanScope, ActivityCategory, SelectableItemVariant, LabelVariant, ButtonVariant, ButtonSize } from '#shared/types';
import { getCategoriesForScope } from '#shared/data/categories';
import { Label, Button, SelectableGroup } from '#shared/ui';

export interface PlanScopeCategorySelectorProps {
  planScope: PlanScope;
  category: ActivityCategory;
  cityName: string;
  onScopeChange: (scope: PlanScope) => void;
  onCategoryChange: (category: ActivityCategory) => void;
  onChangeCityClick: () => void;
}

export function PlanScopeCategorySelector({
  planScope,
  category,
  cityName,
  onScopeChange,
  onCategoryChange,
  onChangeCityClick,
}: PlanScopeCategorySelectorProps) {
  const activeCategories = getCategoriesForScope(planScope);

  const actionSelectHomeScope = () => {
    onScopeChange(PlanScope.HOME);
  };

  const actionSelectCityScope = () => {
    onScopeChange(PlanScope.CITY);
  };

  const actionChangeCity = onChangeCityClick;

  return (
    <div className="space-y-4">
      {/* Scope Selector: At Home vs Selected City */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <Label variant={LabelVariant.UPPERCASE_MUTED}>
            Where is this happening?
          </Label>
          <Button
            type="button"
            variant={ButtonVariant.GHOST}
            size={ButtonSize.XS}
            onClick={actionChangeCity}
            className="!text-[11px] !p-0 !h-auto text-zinc-400 hover:!text-amber-300 font-medium"
            title="Change location in header"
          >
            Change city ({cityName})
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={planScope === PlanScope.HOME ? ButtonVariant.OUTLINE : ButtonVariant.SECONDARY}
            size={ButtonSize.SM}
            onClick={actionSelectHomeScope}
            className={`!rounded-xl !py-2.5 !px-3 font-medium border ${
              planScope === PlanScope.HOME
                ? '!border-amber-500/50 !bg-amber-500/15 !text-amber-300 font-semibold shadow-sm'
                : '!border-zinc-800 !bg-zinc-900/60 !text-zinc-400 hover:!border-zinc-700 hover:!text-zinc-200'
            }`}
            leftIcon={<Home className="h-4 w-4 text-amber-400" />}
          >
            At Home
          </Button>
          <Button
            type="button"
            variant={planScope === PlanScope.CITY ? ButtonVariant.OUTLINE : ButtonVariant.SECONDARY}
            size={ButtonSize.SM}
            onClick={actionSelectCityScope}
            className={`!rounded-xl !py-2.5 !px-3 font-medium border ${
              planScope === PlanScope.CITY
                ? '!border-violet-500/50 !bg-violet-500/15 !text-violet-300 font-semibold shadow-sm'
                : '!border-zinc-800 !bg-zinc-900/60 !text-zinc-400 hover:!border-zinc-700 hover:!text-zinc-200'
            }`}
            leftIcon={<Building2 className="h-4 w-4 text-violet-400" />}
          >
            {cityName}
          </Button>
        </div>
      </div>

      {/* Category Select Grid via SelectableGroup */}
      <SelectableGroup<ActivityCategory>
        label={planScope === PlanScope.HOME ? 'At Home Activity Type' : 'Category'}
        variant={SelectableItemVariant.CARD}
        gridClassName={`grid gap-1.5 ${
          planScope === PlanScope.HOME ? 'grid-cols-3 sm:grid-cols-3' : 'grid-cols-4 sm:grid-cols-4'
        }`}
        options={activeCategories.map((cat) => ({
          value: cat.id,
          icon: cat.emoji,
          label: cat.name,
          accentColor: cat.accentColor,
        }))}
        value={category}
        onChange={onCategoryChange}
      />
    </div>
  );
};
