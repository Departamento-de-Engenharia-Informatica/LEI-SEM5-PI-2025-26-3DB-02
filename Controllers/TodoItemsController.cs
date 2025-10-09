using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using APBA_PortManagementAPI.Models;

namespace APBA_PortManagementAPI.Controllers
{
    /// <summary>
    /// Controller for managing Todo items.
    /// </summary>
    [Route("api/[controller]")]
    [ApiController]
    public class TodoItemsController : ControllerBase
    {
        private readonly TodoContext _context;

        /// <summary>
        /// Initializes a new instance of the <see cref="TodoItemsController"/> class.
        /// </summary>
        /// <param name="context">The database context.</param>
        public TodoItemsController(TodoContext context)
        {
            _context = context;
        }

        /// <summary>
        /// Gets a specific Todo item by ID.
        /// </summary>
        /// <param name="id">The ID of the Todo item.</param>
        /// <returns>The requested Todo item or 404 if not found.</returns>
        [HttpGet("{id}")]
        public async Task<ActionResult<TodoItem>> GetTodoItem(long id)
        {
            var todoItem = await _context.TodoItems.FindAsync(id);

            if (todoItem == null)
                return NotFound();

            return todoItem;
        }

        /// <summary>
        /// Creates a new Todo item.
        /// </summary>
        /// <param name="todoItem">The Todo item to create.</param>
        /// <returns>The created Todo item with its URI.</returns>
        [HttpPost]
        public async Task<ActionResult<TodoItem>> PostTodoItem(TodoItem todoItem)
        {
            _context.TodoItems.Add(todoItem);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetTodoItem), new { id = todoItem.Id }, todoItem);
        }

        /// <summary>
        /// Updates an existing Todo item.
        /// </summary>
        /// <param name="id">The ID of the Todo item to update.</param>
        /// <param name="updatedTodo">The updated Todo item data.</param>
        /// <returns>The updated Todo item or an error message.</returns>
        [HttpPut("{id}")]
        public async Task<ActionResult<TodoItem>> PutTodoItem(long id, TodoItem updatedTodo)
        {
            if (id != updatedTodo.Id)
                return BadRequest("ID in URL does not match ID in body.");

            var existingTodo = await _context.TodoItems.FindAsync(id);

            if (existingTodo == null)
                return NotFound($"TodoItem with ID {id} not found.");

            existingTodo.Name = updatedTodo.Name;
            existingTodo.IsComplete = updatedTodo.IsComplete;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!TodoItemExists(id))
                    return NotFound();
                else
                    throw;
            }

            return Ok(existingTodo);
        }

        /// <summary>
        /// Deletes a Todo item by ID.
        /// </summary>
        /// <param name="id">The ID of the Todo item to delete.</param>
        /// <returns>204 if deleted, 404 if not found.</returns>
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteTodoItem(long id)
        {
            var todoItem = await _context.TodoItems.FindAsync(id);

            if (todoItem == null)
                return NotFound();

            _context.TodoItems.Remove(todoItem);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        /// <summary>
        /// Checks if a Todo item exists.
        /// </summary>
        private bool TodoItemExists(long id)
        {
            return _context.TodoItems.Any(e => e.Id == id);
        }
    }
}
