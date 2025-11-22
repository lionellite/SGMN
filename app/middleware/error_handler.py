from flask import jsonify
from werkzeug.exceptions import HTTPException

def register_error_handlers(app):
    @app.errorhandler(HTTPException)
    def handle_http_exception(e):
        return jsonify({
            'error': e.description,
            'code': e.code
        }), e.code
    
    @app.errorhandler(Exception)
    def handle_generic_exception(e):
        app.logger.error(f"Unhandled exception: {str(e)}")
        return jsonify({
            'error': 'Internal server error',
            'message': str(e) if app.config['DEBUG'] else 'An error occurred'
        }), 500