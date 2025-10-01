using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using APBA_PortManagementAPI.Models;

namespace APBA_PortManagementAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class TodoItemsController : ControllerBase
    {
        private readonly TodoContext _context;

        public TodoItemsController(TodoContext context)
        {
            _context = context;
        }

        // GET: api/TodoItems/5
        [HttpGet("{id}")]
        public async Task<ActionResult<TodoItem>> GetTodoItem(long id)
        {
            var todoItem = await _context.TodoItems.FindAsync(id);

            if (todoItem == null)
            {
                return NotFound();
            }

            return todoItem;
        }

        // POST: api/TodoItems
        [HttpPost]
        public async Task<ActionResult<TodoItem>> PostTodoItem(TodoItem todoItem)
        {
            _context.TodoItems.Add(todoItem);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetTodoItem), new { id = todoItem.Id }, todoItem);
        }

        [HttpPut("{id}")]
        public async Task<ActionResult<TodoItem>> PutTodoItem(long id, TodoItem updatedTodo)
        {
            // Check if the id in URL matches the TodoItem id
            if (id != updatedTodo.Id)
            {
                return BadRequest("ID in URL does not match ID in body");
            }

            // Find the existing item
            var existingTodo = await _context.TodoItems.FindAsync(id);

            if (existingTodo == null)
            {
                return NotFound($"TodoItem with id {id} not found");
            }

            // Show current information (optional, can return it to client)
            var currentInfo = new
            {
                existingTodo.Id,
                existingTodo.Name,
                existingTodo.IsComplete
            };

            // Update the existing item with new values
            existingTodo.Name = updatedTodo.Name;
            existingTodo.IsComplete = updatedTodo.IsComplete;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!TodoItemExists(id))
                {
                    return NotFound();
                }
                else
                {
                    throw;
                }
            }

            // Return the updated item (so you can see what it is after editing)
            return Ok(existingTodo);
        }


        private bool TodoItemExists(long id)
        {
            return _context.TodoItems.Any(e => e.Id == id);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteTodoItem(long id)
        {
            var todoItem = await _context.TodoItems.FindAsync(id);
            if (todoItem == null)
            {
                return NotFound();
            }

            _context.TodoItems.Remove(todoItem);
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }
}
