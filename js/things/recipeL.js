// The left half of the recipe, on its own.
import { alone } from '../games/recipe-card.js';
export const quiet = true;
export default ctx => alone(ctx, 'L', ctx.T.recipe.left);
