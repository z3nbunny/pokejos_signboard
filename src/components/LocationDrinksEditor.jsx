import { useId } from 'react';
import SidesMenuSectionEditor from './SidesMenuSectionEditor';

import {
    DEFAULT_FOUNTAIN_DRINK_BRAND_IDS,
    getFountainDrinkBrands
} from '../data/fountainDrinkBrands';

import {
    SHARED_BEER_ITEM_IDS
} from '../utils/menuLocationDrinks';

const defaultSettings = (menu) => ({
    section: (menu.sections || []).find(
        (section) => section.id === 'drinks'
    ),
    fountainFlavors: {
        ...menu.fountainFlavors,
        brandIds: Array.isArray(menu.fountainFlavors?.brandIds)
            ? menu.fountainFlavors.brandIds
            : DEFAULT_FOUNTAIN_DRINK_BRAND_IDS
    }
});

const ensureFountainOptions = (section, brandIds) => ({
    ...section,
    items: (section.items || []).map((item) => {
        if (item.id !== 'fountain_drinks_and_tea') return item;

        const options = item.availabilityOptions || [];
        const existingSources = new Set(
            options.map((option) => option.drinkSourceId)
        );

        const additions = getFountainDrinkBrands(brandIds)
            .filter((brand) => !existingSources.has(brand.id))
            .map((brand) => ({
                id: `fountain_${brand.id}`,
                name: brand.name,
                nameEs: '',
                drinkSourceId: brand.id
            }));

        return {
            ...item,
            availabilityOptions: [...options, ...additions]
        };
    })
});

export default function LocationDrinksEditor({
    menu,
    locationId,
    locations,
    onLocationChange,
    onChange,
    disabled = false
}) {
    const id = useId();

    const settings =
        menu.drinksByLocation?.[locationId]
        || defaultSettings(menu);

    const sharedDrinks = defaultSettings(menu).section;

    const section = settings.section && {
        ...settings.section,
        items: (settings.section.items || []).map((item) => {
            const sharedBeer = SHARED_BEER_ITEM_IDS.has(item.id)
                ? sharedDrinks?.items.find(
                    (entry) => entry.id === item.id
                )
                : null;

            return sharedBeer
                ? { ...item, priceOptions: sharedBeer.priceOptions }
                : item;
        })
    };

    const selectedBrands =
        Array.isArray(settings.fountainFlavors?.brandIds)
            ? settings.fountainFlavors.brandIds
            : DEFAULT_FOUNTAIN_DRINK_BRAND_IDS;

    const updateSettings = (field, value) => {
        onChange((currentMenu) => {
            const profiles = { ...currentMenu.drinksByLocation };

            for (const location of locations) {
                profiles[location.id] ??= defaultSettings(currentMenu);
            }

            const next = {
                ...profiles[locationId],
                [field]: value
            };

            const brandIds =
                Array.isArray(next.fountainFlavors?.brandIds)
                    ? next.fountainFlavors.brandIds
                    : DEFAULT_FOUNTAIN_DRINK_BRAND_IDS;

            const nextSection = ensureFountainOptions(
                next.section,
                brandIds
            );

            const beerPrices = new Map(
                field === 'section'
                    ? (value.items || [])
                        .filter(
                            (item) => SHARED_BEER_ITEM_IDS.has(item.id)
                        )
                        .map((item) => [
                            item.id,
                            item.priceOptions
                        ])
                    : []
            );

            return {
                ...currentMenu,
                sections: (currentMenu.sections || []).map((entry) =>
                    entry.id === 'drinks'
                        ? {
                            ...entry,
                            items: (entry.items || []).map((item) =>
                                beerPrices.has(item.id)
                                    ? {
                                        ...item,
                                        priceOptions: beerPrices.get(item.id)
                                    }
                                    : item
                            )
                        }
                        : entry
                ),
                drinksByLocation: {
                    ...profiles,
                    [locationId]: {
                        ...next,
                        section: nextSection
                    }
                }
            };
        });
    };

    if (!section) {
        return (
            <p className="text-sm text-text-secondary">
                Add a Drinks section before configuring location drinks.
            </p>
        );
    }

    return (
        <section className="space-y-5 rounded-3xl border border-border bg-bg p-5">
            <div>
                <h3 className="text-lg font-bold text-text-primary">
                    Drinks by Location
                </h3>

                <p className="mt-1 text-sm text-text-secondary">
                    Drink offerings, descriptions, and fountain selections
                    are specific to this store. Domestic and imported beer
                    prices apply at every location. Use Save Draft and
                    Publish Menu to put changes on the TVs.
                </p>
            </div>

            <label
                htmlFor={id}
                className="block max-w-sm space-y-2 text-sm font-bold"
            >
                <span className="block">Editing drinks for</span>

                <select
                    id={id}
                    value={locationId}
                    disabled={disabled}
                    onChange={(event) =>
                        onLocationChange(event.target.value)
                    }
                    className="w-full rounded-xl border border-border bg-surface p-3"
                >
                    {locations.map((location) => (
                        <option key={location.id} value={location.id}>
                            {location.label}
                        </option>
                    ))}
                </select>
            </label>

            <fieldset disabled={disabled} className="space-y-3">
                <legend className="mb-2 text-sm font-bold">
                    Fountain flavors offered here
                </legend>

                <p className="text-xs text-text-secondary">
                    Uncheck a flavor to hide it at this store.
                    Use Sold-Out for temporary shortages.
                    Bottled water remains a separate menu item.
                </p>

                <label className="flex items-center gap-2 text-sm font-bold">
                    <input
                        type="checkbox"
                        checked={settings.fountainFlavors?.enabled !== false}
                        onChange={(event) =>
                            updateSettings('fountainFlavors', {
                                ...settings.fountainFlavors,
                                enabled: event.target.checked
                            })
                        }
                        className="h-4 w-4 accent-accent"
                    />
                    Show fountain flavor logos
                </label>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {getFountainDrinkBrands().map((brand) => (
                        <label
                            key={brand.id}
                            className="flex items-center gap-2 rounded-xl border border-border bg-surface p-3 text-sm font-bold"
                        >
                            <input
                                type="checkbox"
                                checked={selectedBrands.includes(brand.id)}
                                onChange={(event) =>
                                    updateSettings('fountainFlavors', {
                                        ...settings.fountainFlavors,
                                        brandIds: event.target.checked
                                            ? [...selectedBrands, brand.id]
                                            : selectedBrands.filter(
                                                (brandId) => brandId !== brand.id
                                            )
                                    })
                                }
                                className="h-4 w-4 accent-accent"
                            />
                            {brand.name}
                        </label>
                    ))}
                </div>
            </fieldset>

            <SidesMenuSectionEditor
                key={locationId}
                section={section}
                pricingGroups={[]}
                disabled={disabled}
                onChange={(nextSection) =>
                    updateSettings('section', nextSection)
                }
            />
        </section>
    );
}