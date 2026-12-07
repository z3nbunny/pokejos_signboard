export const SHARED_BEER_ITEM_IDS = new Set([
    'domestic_beer',
    'imported_beer'
]);

export function createLocationMenuDisplayModel(menu, locationId) {
    const localDrinks = menu?.drinksByLocation?.[locationId];

    if (!localDrinks?.section) {
        return menu;
    }

    const sharedDrinks = (menu.sections || []).find(
        (section) => section.id === 'drinks'
    );

    const fountainFlavors =
        localDrinks.fountainFlavors ?? menu.fountainFlavors ?? {};

    const fountainSources = Array.isArray(fountainFlavors.brandIds)
        ? new Set([
            ...fountainFlavors.brandIds,
            'sweet_tea',
            'unsweet_tea'
        ])
        : null;

    const items = (localDrinks.section.items || []).map((item) => {
        const sharedBeer = SHARED_BEER_ITEM_IDS.has(item.id)
            ? (sharedDrinks?.items || []).find(
                (sharedItem) => sharedItem.id === item.id
            )
            : null;

        let result = sharedBeer
            ? { ...item, priceOptions: sharedBeer.priceOptions }
            : item;

        if (item.id === 'fountain_drinks_and_tea' && fountainSources) {
            result = {
                ...result,
                availabilityOptions: (item.availabilityOptions || []).filter(
                    (option) =>
                        !option.drinkSourceId
                        || fountainSources.has(option.drinkSourceId)
                )
            };
        }

        return result;
    });

    const drinksSection = {
        ...localDrinks.section,
        id: 'drinks',
        items
    };

    const sections = (menu.sections || []).map((section) =>
        section.id === 'drinks' ? drinksSection : section
    );

    if (!sharedDrinks) {
        sections.push(drinksSection);
    }

    return {
        ...menu,
        fountainFlavors,
        sections
    };
}