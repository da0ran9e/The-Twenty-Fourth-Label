// The right half of the recipe, on its own.
import { alone } from '../games/recipe-card.js';
export const quiet = true;
export default ctx => alone(ctx, 'R', ctx.T.recipe.right);
